# Rust Stack — ATS Recruitment (BE + FE)

Stack Rust đang dự phòng/parallel chạy cạnh stack TS cũ (`apps/frontend`, `apps/api`, `apps/backend`).
Cutover xoá TS chỉ khi parity xong (xem cuối file). Deploy artifact: `Dockerfile.rust` +
`docker-compose.rust.yml`, CI: `.github/workflows/ci-rust.yml`.

## Kiến trúc

```
apps/rust-api   BE — axum 0.8 + SQLx 0.9, binary `ats-api` (+ bin `seed`).
                Migrations tự chạy khi khởi động: sqlx::migrate!("./migrations")
                nhúng file .sql vào binary lúc compile (không cần migrations ở runtime).
                Serve cả API lẫn FE static (SPA fallback → index.html).

apps/rust-web   FE — Dioxus 0.6 + trunk. `trunk build --release` → dist/ (wasm/js/css).
                Dev: `trunk serve --port 8090`, gọi API :8080.
```

| Layer        | Stack                       | Chạy ở đâu                        |
|--------------|-----------------------------|-----------------------------------|
| BE API       | axum 0.8 / SQLx 0.9 / tokio | host (`cargo run`) hoặc container |
| FE           | Dioxus 0.6 (wasm) + trunk   | trunk dev server :8090, hoặc dist/ được BE serve |
| DB           | PostgreSQL 16               | container `postgres` (compose)    |
| Mail         | stub                        | in-process                        |
| Rate-limit   | in-memory                   | BE process (không redis)          |

## Chạy dev (host, không Docker)

Yêu cầu: Rust stable + trunk + PG dev (`sentinel-test-pg` @ 127.0.0.1:55434,
user `blockchain` / `blockchain_main`, DB `ats_rust` — đã seed).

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

FE build riêng bởi trunk — **không** build trong image (trunk build nặng):

```bash
cd apps/rust-web && trunk build --release   # ra apps/rust-web/dist
docker compose -f docker-compose.rust.yml up --build
# API + static: http://localhost:8080  (dist được mount vào /app/web, STATIC_DIR=/app/web)
# PG: 127.0.0.1:55432, user/pass/db: blockchain / blockchain_main / ats_rust (volume pgdata)
```

`Dockerfile.rust`: builder `rust:1-slim-bookworm` (cache layer manifests + dummy src trước,
build deps, sau đó copy src + migrations thật); runtime `debian:bookworm-slim`,
binary `/usr/local/bin/ats-api`, user non-root UID 10001, `ENTRYPOINT ["/usr/local/bin/ats-api"]`.

## Env

| Biến           | Bắt buộc | Mặc định (code)                                   | Compose mặc định                              |
|----------------|----------|---------------------------------------------------|-----------------------------------------------|
| DATABASE_URL   | Có       | (panics nếu thiếu)                                | postgresql://blockchain:blockchain_main@postgres:5432/ats_rust |
| JWT_SECRET     | Có       | (panics nếu thiếu)                                | dev-only-jwt-secret-change-me                 |
| PORT           | Không    | 8080                                              | 8080                                          |
| FRONTEND_URL   | Không    | localhost:8090 (cho CORS/redirect)                | http://localhost:8090                         |
| STATIC_DIR     | Không    | ../rust-web/dist (từ CWD)                         | /app/web                                      |
| CORS_ORIGINS   | Không    | FRONTEND_URL + localhost:8090                     | —                                             |
| JWT_EXPIRES_IN | Không    | (xem config.rs)                                   | —                                             |

## CI (.github/workflows/ci-rust.yml)

- `check`: dtolnay/rust-toolchain@stable (+wasm32), Swatinem/rust-cache, `cargo check --bin ats-api`,
  `cargo test`. **Không** gate `cargo fmt --check` — repo chưa fmt sạch (sẽ bật lại sau khi fmt).
  `cargo test` chạy không set DATABASE_URL: test DB (`src/db/db_test.rs`) tự skip theo convention
  của repo khi thiếu env. Chạy thật với DB dev hiện tại thì fail (xem Deviances).
- `web`: taiki-e/install-action@trunk → `trunk build --release` trong `apps/rust-web`.
- `docker`: `docker build -f Dockerfile.rust -t ats-rust:ci .` (chỉ chạy sau khi check+web pass).

## Deviances / khác biệt đã biết (so với ý tưởng "parity hoàn toàn")

- **Mail**: stub in-process, không gửi SMTP thật.
- **Storage module**: sync count-only (báo số bản ghi migrated), không migrate dữ liệu thật.
- **AI bulk**: xử lý inline trong request, không có worker queue riêng.
- **bcrypt cost 12** — đúng chuẩn nhưng login chậm hơn mức dev-server TS.
- **Rate-limit in-memory** — không cần redis, nhưng không shared giữa replicas.
- **`users.role`**: migration dùng enum PG `"UserRole"` nhưng model `User.role` là `String` →
  `db_model_roundtrip` fail (pre-existing, chưa sửa — ngoài phạm vi artifact này).
- DB dev `ats_rust` đã bị seed 2 lần (users=8 ≠ 4) → `db_seed_counts` fail trên dev DB;
  test sẽ pass trên DB mới migrate+seed sạch.
- **TS chưa xoá**: `apps/frontend`, `apps/api`, `apps/backend` vẫn tồn tại; artifact Rust
  chạy song song, không can thiệp.

## Lộ trình cutover

1. Parity xác nhận (contract + UI) qua `scripts/rust-parity.sh` + smoke test thủ công.
2. Fix deviances trên (hoặc ghi nhận accepted).
3. Chạy compose Rust làm primary; giám sát.
4. **Xoá** `apps/frontend`, `apps/api`, `apps/backend` + Dockerfile/compose/CI TS cũ.
5. Đổi `rust-api` → `api`, `rust-web` → `web`; artifact trở thành chính thức.
