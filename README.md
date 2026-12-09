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

# ATS Recruitment — Rust Stack

Hệ thống quản trị tuyển dụng (ATS) viết hoàn toàn bằng Rust: **axum + SQLx** cho backend và **Dioxus 0.6 (WASM) + trunk** cho frontend. Repo chỉ chứa Rust, không còn app Node/TS.

## Tính năng

- **Tuyển dụng**: tin tuyển dụng, ứng viên, pipeline 7 trạng thái, lịch phỏng vấn, đánh giá (scorecard), offer.
- **Portal ứng viên**: ứng tuyển, tra cứu trạng thái, bài test năng lực, xác thực email.
- **HRIS**: hồ sơ nhân viên, onboarding, nghỉ phép, bảng lương tháng (BHXH/BHYT/BHTN + thuế TNCN lũy tiến), xuất PDF.
- **Quản trị**: người dùng & phân quyền RBAC (ADMIN/HR/INTERVIEWER/EMPLOYEE), bài viết, audit log, báo cáo dashboard/funnel/sources.
- **AI**: chấm điểm CV qua Gemini API (best-effort, không chặn luồng chính).
- **Bảo mật**: JWT HS256 trong cookie HttpOnly, CSRF double-submit, rate-limit in-memory, brute-force lockout.

## Kiến trúc

```
apps/rust-api   BE — axum 0.8 + SQLx 0.9, binary `ats-api` (+ `seed`).
                Migrations nhúng vào binary, tự chạy khi khởi động.
                Serve cả API lẫn FE static (SPA fallback → index.html).

apps/rust-web   FE — Dioxus 0.6 + trunk. `trunk build --release` → dist/.

docs/rust       Contract API 118 endpoint, parity report, schema Prisma tham chiếu.
```

| Layer      | Stack                           |
|------------|---------------------------------|
| BE API     | axum 0.8 / SQLx 0.9 / tokio     |
| FE         | Dioxus 0.6 (WASM) + trunk       |
| DB         | PostgreSQL 15/16                |
| AI         | Gemini HTTP API                 |
| Rate-limit | in-memory (không cần Redis)     |

## Chạy dev trên host

Yêu cầu: Rust stable, `trunk`, `wasm32-unknown-unknown`, PostgreSQL đang chạy.

```bash
cp .env.example .env            # sửa DATABASE_URL + JWT_SECRET
cd apps/rust-api && cargo run --bin seed   # migrate + seed (idempotent)
cd ../.. && bash scripts/run-rust-dev.sh
# BE: http://localhost:8080
# FE: http://localhost:8090  (trunk serve, hot reload)
```

Nếu dùng container PG test có sẵn của repo:

```bash
DATABASE_URL=postgresql://blockchain:blockchain_main@127.0.0.1:55434/ats_rust \
JWT_SECRET=dev-secret bash scripts/run-rust-dev.sh
```

Tài khoản seed (mật khẩu `password123`):

| Email | Role |
|---|---|
| admin@ats.com | ADMIN |
| hr@example.com | HR |
| interviewer@example.com | INTERVIEWER |
| employee@example.com | EMPLOYEE |

> Khi Admin tạo tài khoản mới mà để trống mật khẩu, BE dùng mật khẩu mặc định
> `Welcome@123` (chỉ dành cho môi trường dev/demo; đổi ngay khi dùng thật).

## Build production

```bash
# Một lệnh duy nhất: build BE+FE, chạy PostgreSQL, tự migrate + tự seed khi DB trống.
docker compose up --build
# API + FE: http://localhost:8080
# PG chỉ trong network compose; debug:
#   docker compose exec postgres psql -U blockchain -d ats_rust
```

Không cần chạy `cargo`, `trunk`, `seed` hay bất kỳ service nào bên ngoài Docker.

Hoặc build image độc lập (đã gồm FE):

```bash
docker build -t ats-rust .
docker run --rm -p 8080:8080 \
  -e DATABASE_URL=postgresql://... \
  -e JWT_SECRET=... \
  ats-rust
# FE đã nằm trong image tại /app/web (STATIC_DIR mặc định)
```

## Kiểm thử

```bash
# BE unit tests
cd apps/rust-api && cargo test

# FE build
cd apps/rust-web && trunk build

# Parity 118 endpoint (cần server đang chạy + token admin)
BASE_URL=http://127.0.0.1:8080/api TOKEN=... bash scripts/rust-parity.sh
```

Kết quả parity hiện tại: **PASS=118 / STUB=0 / FAIL=0** (8 route RAW trả bytes/redirect trực tiếp). Xem `docs/rust/parity.md`.

## Biến môi trường

Xem `.env.example`. Bắt buộc: `DATABASE_URL`, `JWT_SECRET`. Các biến chính: `PORT` (8080), `FRONTEND_URL`, `STATIC_DIR`, `CORS_ORIGINS`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_SEC`.

## Tài liệu

- `docs/rust/README.md` — vận hành, deploy, deviations.
- `docs/rust/api-contract.md` — 118 endpoint, guard/role, RAW routes.
- `docs/rust/parity.md` — kết quả parity từng module.
- `docs/rust/schema.prisma` — schema CSDL tham chiếu (Rust migrations là nguồn chính).
- `docs/ARCHITECTURE.md` — kiến trúc tổng quan.
