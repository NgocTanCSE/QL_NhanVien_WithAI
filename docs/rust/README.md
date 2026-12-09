<!--
  Copyright 2026 NgocTanCSE (Lê Ngọc Tân)

  Licensed under the Apache License, Version 2.0 (the "License");
  you may not use this file except in compliance with the License.
  You may obtain a copy of the License at

      http://www.apache.org/licenses/LICENSE-2.0

  Unless required by applicable law or agreed to in writing, software
  distributed under the License is distributed on an "AS IS" BASIS,
  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
  See the License for the specific language governing permissions and
  limitations under the License.
-->

# Rust Stack — ATS Recruitment (BE + FE)

Repo đã cutover: chỉ còn Rust. Deploy artifact: `Dockerfile` + `docker-compose.yml`, CI: `.github/workflows/ci.yml`.

FE: **40/40 route** đã port sang Dioxus, không còn file TS/JS/package.json.
Các trang từng ở dạng rút gọn đã được hoàn thiện (jobs CRUD, pipeline, application
detail với comments/tests/offers, evaluations scorecard, settings tabs, portal
timeline, notifications). Theo dõi chi tiết: `docs/rust/fe-completion-plan.md`.

## Kiến trúc

```
apps/rust-api   BE — axum 0.8 + SQLx 0.9, binary `ats-api` (+ bin `seed`).
                Migrations tự chạy khi khởi động: sqlx::migrate!("./migrations")
                nhúng file .sql vào binary lúc compile (không cần migrations ở runtime).
                Serve cả API lẫn FE static (SPA fallback → index.html).

apps/rust-web   FE — Dioxus 0.6 + trunk. `trunk build --release` → dist/ (wasm/js/css).
                Dev: `trunk serve --port 8090`, gọi API :8080.
                Production: Dockerfile stage `web-builder` build sẵn, copy vào /app/web.
```

| Layer        | Stack                       | Chạy ở đâu                        |
|--------------|-----------------------------|-----------------------------------|
| BE API       | axum 0.8 / SQLx 0.9 / tokio | host (`cargo run`) hoặc container |
| FE           | Dioxus 0.6 (wasm) + trunk   | trunk dev server :8090, hoặc dist/ được BE serve |
| DB           | PostgreSQL 16               | container `postgres` (compose)    |
| Mail         | stub                        | in-process                        |
| Rate-limit   | in-memory                   | BE process (không redis)          |

Tài khoản seed (mật khẩu `password123`): `admin@ats.com` (ADMIN),
`hr@example.com` (HR), `interviewer@example.com` (INTERVIEWER),
`employee@example.com` (EMPLOYEE).

## Chạy dev (host, không Docker)

Yêu cầu: Rust stable + trunk + PostgreSQL. Mặc định script dùng PG dev
`sentinel-test-pg` @ 127.0.0.1:55434, user `blockchain` / `blockchain_main`, DB `ats_rust`.

```bash
bash scripts/run-rust-dev.sh
# BE: cargo run --bin ats-api   → http://localhost:8080
# FE: trunk serve --port 8090   → http://localhost:8090
# Ctrl+C giết cả hai process (trap).
```

Seed lại DB (connect → migrate → seed, idempotent theo logic seed.rs):

```bash
cd apps/rust-api && cargo run --bin seed
# DATABASE_URL mặc định: postgresql://blockchain:blockchain_main@127.0.0.1:55434/ats_rust
```

## Build production (Docker)

Dockerfile multi-stage build cả BE lẫn FE (stage `web-builder` dùng trunk), image self-contained:

```bash
docker compose up --build
# API + static: http://localhost:8080  (FE nằm trong image tại /app/web, STATIC_DIR=/app/web)
# API tự migrate + tự seed khi DB trống (AUTO_SEED=true mặc định).
# FE ở root; API ở /api (tránh trùng route FE /jobs). Health/metrics ở root.
# PG chỉ trong network compose; debug: docker compose exec postgres psql -U blockchain -d ats_rust
```

`Dockerfile`: stage `builder` (rust:1-slim-bookworm, cache manifests + dummy src, build
`ats-api` + `seed`); stage `web-builder` (trunk 0.22.2 prebuilt, wasm32, `trunk build --release`);
runtime `debian:bookworm-slim`, binary `/usr/local/bin/{ats-api,seed}` + FE `/app/web`,
user non-root UID 10001, `ENTRYPOINT ["/usr/local/bin/ats-api"]`.

## Env

| Biến           | Bắt buộc | Mặc định (code)                                   | Compose mặc định                              |
|----------------|----------|---------------------------------------------------|-----------------------------------------------|
| DATABASE_URL   | Có       | (panics nếu thiếu)                                | postgresql://blockchain:blockchain_main@postgres:5432/ats_rust |
| JWT_SECRET     | Có       | (panics nếu thiếu)                                | dev-only-jwt-secret-change-me                 |
| PORT           | Không    | 8080                                              | 8080                                          |
| FRONTEND_URL   | Không    | http://localhost:8080 (CORS/redirect)             | http://localhost:8080                         |
| STATIC_DIR     | Không    | ../rust-web/dist (từ CWD)                         | /app/web                                      |
| CORS_ORIGINS   | Không    | FRONTEND_URL + localhost:8090                     | —                                             |
| JWT_EXPIRES_IN | Không    | (xem config.rs)                                   | —                                             |
| GEMINI_API_KEY / GEMINI_MODEL | Không | — (AI trả lỗi mềm nếu thiếu)     | —                                             |
| RATE_LIMIT_MAX / RATE_LIMIT_WINDOW_SEC | Không | 100 / 60                          | —                                             |
| AUTO_SEED      | Không    | true (chỉ seed khi bảng users trống)              | true                                          |
| SERVE_STATIC   | Không    | true (nếu có index.html)                          | true (Docker); false khi dev/parity            |
| GOOGLE_CALLBACK_URL | Không | `{BACKEND_URL}/auth/google/callback`           | `http://localhost:8080/api/auth/google/callback` |

## CI (.github/workflows/ci.yml)

- `check`: dtolnay/rust-toolchain@stable (+wasm32), Swatinem/rust-cache, `cargo fmt --check`,
  `cargo check --bin ats-api`, `cargo clippy --all-targets -- -D warnings`, `cargo test`.
  `cargo test` chạy không set DATABASE_URL: test DB (`src/db/db_test.rs`) tự skip theo convention
  của repo khi thiếu env.
- `web`: taiki-e/install-action@trunk → `cargo fmt --check` + `trunk build --release` trong `apps/rust-web`.
- `docker`: `docker build -f Dockerfile -t ats-rust:ci .` (chỉ chạy sau khi check+web pass).
  Image self-contained: stage `web-builder` build FE, runtime copy vào `/app/web`.

## Deviances / khác biệt đã biết

- **Mail**: stub in-process, không gửi SMTP thật.
- **Storage module**: sync count-only (báo số bản ghi migrated), không migrate dữ liệu thật.
- **AI bulk**: xử lý inline trong request, không có worker queue riêng.
- **bcrypt cost 12** — đúng chuẩn nhưng login chậm hơn mức dev-server TS.
- **Rate-limit in-memory** — không cần redis, nhưng không shared giữa replicas.
- **`users.role`**: model `User.role` là `String`; một số test DB cũ có thể lệch enum PG.
  Seed sạch + DB mới migrate là pass.
- Image Docker đã build FE; chỉ cần `trunk build` khi chạy FE dev trên host.

## Lịch sử cutover

1. Parity xác nhận qua `scripts/rust-parity.sh` + smoke test thủ công: **118/118 PASS**.
2. Chạy song song stack Rust; sửa 8 module BE còn stub + 15 page HR/Admin.
3. **Đã xoá** `apps/frontend`, `apps/api`, `apps/backend`, `apps/ai-service`, toàn bộ
   `packages/*` TS và Dockerfile/compose/CI cũ.
4. Artifact chính thức: `Dockerfile` (self-contained BE+FE), `docker-compose.yml`,
   `.github/workflows/ci.yml`.
