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

# ATS Recruitment — Architecture

## System Overview

ATS là nền tảng quản trị tuyển dụng gồm một backend axum phục vụ REST API và một
frontend Dioxus/WASM. Backend đồng thời serve file tĩnh của FE nên production chỉ cần
một process + PostgreSQL.

```
┌──────────────────────────────────────────────────────────────┐
│                         Browser                              │
│   Dioxus 0.6 WASM (CSR) — assets/app.css, fetch API          │
└───────────────────────────┬──────────────────────────────────┘
                            │ HTTP (cookie HttpOnly + CSRF)
┌───────────────────────────▼──────────────────────────────────┐
│                    apps/rust-api (axum)                      │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ Middleware: CORS → rate-limit → CSRF → trace           │  │
│  ├────────────────────────────────────────────────────────┤  │
│  │ 21 modules / 118 route                                 │  │
│  │ auth · users → jobs → candidates → applications        │  │
│  │ interviews · evaluations · offers · tests · comments   │  │
│  │ employees · leaves · payslips · onboarding             │  │
│  │ notifications · posts · reports · audit · storage · AI │  │
│  ├────────────────────────────────────────────────────────┤  │
│  │ Auth: JWT HS256 (cookie `ats_access_token`) + RBAC     │  │
│  │ Response: { success, data, timestamp, path }           │  │
│  │ Error:    { success:false, error:{ statusCode, ... } } │  │
│  └────────────────────────────────────────────────────────┘  │
│  SQLx pool (runtime queries) · migrations nhúng binary       │
│  Static: STATIC_DIR + SPA fallback → index.html              │
└───────────────────────────┬──────────────────────────────────┘
                            │
                 ┌──────────▼──────────┐
                 │  PostgreSQL 15/16   │
                 │  20 bảng / 12 enum  │
                 └─────────────────────┘
```

## Thành phần

| Thành phần | Đường dẫn | Ghi chú |
|---|---|---|
| BE binary | `apps/rust-api/src/main.rs` | `ats-api`, port 8080 |
| Router | `apps/rust-api/src/modules/*.rs` | 21 module, 118 endpoint |
| Auth | `apps/rust-api/src/auth/**` | JWT extractor, RBAC, bcrypt, brute-force |
| Middleware | `apps/rust-api/src/middleware/**` | CSRF fail-closed, rate-limit in-memory |
| DB | `apps/rust-api/src/db/**` | pool, models, seed, migrations |
| FE | `apps/rust-web/src/**` | Dioxus router, pages, components |
| Theme | `apps/rust-web/assets/app.css` | dark 60/30/10 + motion |
| Contract | `docs/rust/api-contract.md` | nguồn đối chiếu parity |

## Luồng xác thực

1. `POST /auth/login` kiểm tra bcrypt, phát JWT HS256 (`sub`, `email`, `role`) và set
   cookie `ats_access_token` (HttpOnly, SameSite=Lax) + cookie `XSRF-TOKEN`.
2. FE đọc cookie `XSRF-TOKEN` và gửi header `x-xsrf-token` cho mutation.
3. Middleware CSRF so khớp cookie/header (fail-closed), bỏ qua các route public/auth.
4. `AuthUser` extractor verify JWT; handler gọi `require_role` cho RBAC.
5. Google OAuth: `GET /auth/google` redirect; callback set cookie rồi redirect FE.

## Dữ liệu

- 20 bảng, 12 enum PostgreSQL; migrations trong `apps/rust-api/migrations/`.
- SQLx dùng runtime query (không macro `query!`), enum cast `::text` / `$n::text::"Enum"`,
  DECIMAL đọc qua `::float8`.
- Seed: 4 persona (admin/hr/interviewer/employee, mật khẩu `password123`), 5 ứng viên,
  2 tin tuyển dụng, hồ sơ EMP-0001 lương 15.000.000 VND, 15 câu quiz.
- Payroll VN: BHXH 8%, BHYT 1.5%, BHTN 1%, giảm trừ 11 triệu, thuế lũy tiến 5 bậc;
  export PDF sinh trực tiếp (không phụ thuộc pdfkit).

## Triển khai

- `Dockerfile`: multi-stage Rust build, runtime Debian slim non-root.
- `docker-compose.yml`: PostgreSQL 16 + ats-api; mount `apps/rust-web/dist` vào `/app/web`.
- CI: cargo check/test BE, trunk build FE, docker build.
- Không còn Redis/BullMQ; rate-limit chạy trong process.

## Deviations

Xem `docs/rust/README.md` — mail stub, storage sync count-only, AI bulk không worker,
rate-limit không shared giữa replicas, FE dist build riêng bằng trunk.
