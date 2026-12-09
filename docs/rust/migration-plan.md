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

> **Lịch sử migration (đã hoàn tất 2026-12-04).** Tài liệu này ghi lại kế hoạch chuyển từ stack Node/TS sang Rust.
> Repo hiện chỉ còn `apps/rust-api` + `apps/rust-web`; xem README để chạy.

# KẾ HOẠCH: Port toàn bộ BE + FE sang Rust — KHÔNG còn FE cũ

> Quyết định (user, 2026-12-03): **không muốn thấy một dòng FE cũ nào** trong kết quả cuối.
> Trạng thái: Phase 1 (foundation) — đang triển khai.
> Plan TS cũ (`tasks/plan.md`) đã hoàn tất — giữ nguyên, không liên quan.

## 0. Quyết định kiến trúc (đã chốt)

| Hạng mục | Quyết định |
|---|---|
| BE | **axum** + **SQLx** (query runtime, KHÔNG dùng macro `query!` cần DB lúc build) + tokio |
| FE | **Dioxus** (CSR/WASM). Build bằng `dx`; fallback `trunk` (đã cài sẵn) nếu không cài được dx |
| DB | Giữ nguyên PostgreSQL schema Prisma (20 bảng, 12 enum) — migration SQL sinh từ Prisma DDL |
| Chiến lược | Xây **cạnh tranh** `apps/rust-api` + `apps/rust-web`; TS (BE cũ/Next) vẫn chạy đến khi parity |
| BFF | **Biến mất**: axum tự set/xoá cookie `ats_access_token` HttpOnly + serve static FE → same-origin |
| AI | Port `apps/ai-service` (FastAPI) + prompt Gemini trong `ai.service.ts` thành module Rust (`reqwest`) |
| Cutover | Phase 5: xoá `apps/frontend`, `apps/api`, `apps/backend`, `apps/ai-service`; cập nhật compose/CI/README |

## 1. Cấu trúc đích

```
apps/rust-api/                 # axum + sqlx + tokio (1 binary)
  src/main.rs                  # bootstrap: config → pool → migrate → router → layers → serve
  src/config.rs                # env: DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, PORT, FRONTEND_URL,
                               #      CORS_ORIGINS, STATIC_DIR (serve Dioxus dist)
  src/state.rs                 # AppState { db: PgPool, config: Arc<Config> }
  src/error.rs                 # AppError { status, message } + IntoResponse => envelope lỗi
  src/response.rs              # ok(uri,data) + RawResponse extension + EnvelopeLayer (bọc 2xx)
  src/auth/jwt.rs              # encode/decode HS256 claims {sub,email,role}
  src/auth/extractor.rs        # AuthUser (đọc Bearer HOẶC cookie ats_access_token)
  src/auth/roles.rs            # require_role(user,&["ADMIN","HR"]) -> Result<(),AppError>
  src/auth/password.rs         # bcrypt hash/verify
  src/middleware/csrf.rs       # port 1:1 csrf.middleware.ts (+ 11 unit test port)
  src/middleware/rate_limit.rs # port 1:1 rate-limit.middleware.ts (in-memory TTL + 429)
  src/db/mod.rs                # connect() + pub mod models + pub mod seed
  src/db/models/*.rs           # FromRow structs 20 bảng; enum dùng &str constants
  src/db/seed.rs               # port seed.ts (dev-tool Rust)
  src/modules/<name>.rs        # 21 module, mỗi file `pub fn router() -> Router<AppState>`
  src/bin/seed.rs              # cargo run --bin seed
  migrations/0001_init.sql     # sinh từ prisma migrate diff --from-empty
apps/rust-web/                 # Dioxus CSR
  Dioxus.toml|Trunk.toml, index.html, assets/styles.css (tailwind build-time)
  src/main.rs, src/router.rs, src/api/{mod.rs,types.rs}, src/auth.rs
  src/components/{layout,ui,...}, src/pages/<slug>.rs  # 40 page
docs/rust/api-contract.md      # 118 route (đã sinh — nguồn sự thật cho agent)
docs/rust/react2dioxus.md      # cheat sheet port page (R1-A3 tạo)
```

## 2. Compatibility contract (BẮT BUỘC — để FE port không phải sửa logic)

1. **Path giữ nguyên** 100% theo `docs/rust/api-contract.md` (vd `/auth/login`, `/jobs/public/:id`).
2. **Envelope**: thành công `{"success":true,"data":...,"timestamp":"...Z","path":"/..."}`; lỗi `{"success":false,"error":{"statusCode":n,"message":"...","timestamp":"...Z","path":"/..."}}`. Ngoại lệ RAW: trả bytes/redirect trực tiếp (8 route, xem contract).
3. **Timestamp**: ISO millisecond + `Z` (giống `Date.toISOString()` của JS).
4. **JSON field**: camelCase (như Prisma trả). DB snake_case.
5. **JWT**: HS256, secret `JWT_SECRET`, claims `{sub,email,role}`, exp theo `JWT_EXPIRES_IN` (7d mặc định). Role là string; `CANDIDATE` không thuộc enum.
6. **Cookie**: `ats_access_token` HttpOnly, SameSite=Lax, Path=/, maxAge 7d. Login set, logout xoá. KHÔNG cần BFF.
7. **CSRF**: port y hệt logic BE cũ: safe method → set cookie `XSRF-TOKEN` (httpOnly=false); unsafe → (a) `sec-fetch-site: cross-site` → 403; (b) có Origin/Referer → phải trong allowlist `[FRONTEND_URL, CORS_ORIGINS]`; (c) có cookie XSRF → header `x-xsrf-token` phải khớp; (d) không Origin/Referer/sfs → cho qua.
8. **Roles**: đọc `@Roles` (method trước, class sau) theo contract; EXACT match chuỗi.
9. **Pagination**: page=1, limit=20 (tối đa 100), các query phụ (status/jobId/keyword/month/year...) như `PaginationDto`.
10. **Số/tiền**: cột Decimal → `::float8` trong SELECT (khớp number JS); BYTEA chỉ trả trong RAW (không nhét vào JSON).
11. **Upload CV**: multipart field `cv`; chỉ `application/pdf` + magic bytes `%PDF-`; xoá temp sau khi lưu.
12. **Envelope lỗi dùng message** đúng như HttpExceptionFilter (chuỗi hoặc object message — FE đọc `error.message`).

## 3. Module BE (118 endpoint) — map file

| Module | # | Nguồn TS | Đích Rust |
|---|---|---|---|
| auth | 15 | `modules/auth/*` | `src/modules/auth.rs` + `src/modules/auth/` nếu cần |
| users | 4 | `modules/users/*` | `src/modules/users.rs` |
| candidates | 11 | `modules/candidates/*` | `src/modules/candidates.rs` |
| jobs | 8 | `modules/jobs/*` | `src/modules/jobs.rs` |
| applications | 10 | `modules/applications/*` | `src/modules/applications.rs` |
| comments | 3 | `modules/comments/*` | `src/modules/comments.rs` |
| interviews | 6 | `modules/interviews/*` | `src/modules/interviews.rs` |
| evaluations | 5 | `modules/evaluations/*` | `src/modules/evaluations.rs` |
| offers | 6 | `modules/offers/*` | `src/modules/offers.rs` |
| tests | 6 | `modules/tests/*` | `src/modules/tests.rs` |
| employees | 8 | `modules/employees/*` | `src/modules/employees.rs` |
| leaves | 5 | `modules/leaves/*` | `src/modules/leaves.rs` |
| payslips | 6 | `modules/payslips/*` | `src/modules/payslips.rs` |
| posts | 5 | `modules/posts/*` | `src/modules/posts.rs` |
| notifications | 7 | `modules/notifications/*` | `src/modules/notifications.rs` |
| reports | 4 | `modules/reports/*` | `src/modules/reports.rs` |
| ai | 4 | `modules/ai/*` + `apps/ai-service/main.py` | `src/modules/ai.rs` (reqwest → Gemini) |
| audit | 1 | `modules/audit/*` | `src/modules/audit.rs` |
| storage | 1 | `modules/storage/*` | `src/modules/storage.rs` |
| monitoring | 1 | `modules/monitoring/*` | `src/modules/monitoring.rs` |
| health | 2 | `modules/health/*` | `src/modules/health.rs` |

## 4. FE pages (40) — nhóm port

- **Public/auth (13)**: `/`, `/login`, `/jobs`, `/jobs/[id]` (+form apply), `/verify-email`, `/forgot-password`, `/reset-password`, `/auth/callback`, `/auth/verify-pending`, `/cookies`, `/privacy`, `/terms`, `not-found`.
- **Portal (3)**: `/portal`, `/portal/test` (query `test`&`category`), `/portal/status`.
- **Dashboard core (10)**: `/dashboard`, `/dashboard/pipeline`, `/dashboard/pipeline/[id]`, `/dashboard/applications/[id]`, `/dashboard/jobs`, `/dashboard/interviews`, `/dashboard/evaluations`, `/dashboard/interviewer`, `/dashboard/my-applications`, `/dashboard/settings`.
- **HR/Admin (14)**: `/dashboard/hr`, `/dashboard/hr/employees`, `/dashboard/hr/leaves`, `/dashboard/hr/onboarding`, `/dashboard/hr/payslips`, `/dashboard/payslips/admin`, `/dashboard/employee/{leaves,onboarding,payslips,profile}`, `/dashboard/reports`, `/dashboard/users`, `/dashboard/admin`, `/dashboard/admin/posts`, `/dashboard/admin/logs`.
- Map UI: layouts `dashboard-layout.tsx`, `public-header.tsx`, `footer.tsx`; 36 component giữ class Tailwind y nguyên; Tailwind build-time quét `src/**/*.rs`.

## 5. Rounds (3 agent/lần — model `ifm/IFM/K2-Horizon-375B-A23B`)

### Round 1 — Foundation (song song)
- **A1 (rust-api scaffold + middleware + auth)**: Cargo deps, config/state/error/response, EnvelopeLayer, JWT extractor, roles helper, CSRF + rate-limit (port + test), health/monitoring, router skeleton 21 module stub, **auth module đầy đủ 15 endpoint**.
  - Gate: `cargo check` + `cargo test` (csrf/jwt) + `cargo run` curl `/health`, login (cookie), `/auth/me`, 403 sai role.
- **A2 (db layer)**: migrations từ Prisma DDL, 20 model structs, enum constants, seed port, `db::connect`, test DB trên Postgres local.
  - Gate: `cargo test db_` + migrate + seed → đếm bảng/rows.
- **A3 (rust-web scaffold)**: Dioxus project + router 40 route + api client (unwrap envelope, 401→login) + auth store + layout shell + **/login page port đầy đủ** + placeholder pages.
  - Gate: `dx build --platform web` (hoặc `trunk build`) xanh; không có Next.

### Round 2 — BE wave 1 + FE public
- **A1**: jobs(8) + candidates(11) + applications(10) + comments(3) + storage(1) — gồm upload apply, view/download-cv RAW, export CSV RAW, analyze AI call.
- **A2**: interviews(6) + evaluations(5) + offers(6, accept→Employee transaction) + tests(6, server-side chấm).
- **A3**: 13 page public/auth + `/portal` + `/portal/test`.
  - Gate: `cargo test` + smoke script các flow; FE build xanh.

### Round 3 — BE wave 2 + FE dashboard
- **A1**: employees(8) + leaves(5) + payslips(6, payroll VN + export PDF RAW).
- **A2**: posts(5) + notifications(7) + users(4) + audit(1) + reports(4) + monitoring(1) + ai(4) + storage(1).
- **A3**: 10 page dashboard core.
  - Gate: parity script (curl Rust vs TS cùng request → data bằng nhau) + FE build.

### Round 4 — Parity + FE remaining
- **A1**: port `apps/ai-service` (parse-cv/score-match/summarize-cv) vào `modules/ai.rs`; test prompt JSON shape.
- **A2**: script parity toàn bộ 118 route (method/path/status/envelope) + fix lệch; rate-limit/csrf e2e.
- **A3**: 14 page HR/Admin + settings.
  - Gate: `cargo test` toàn bộ, smoke 100% critical flows.

### Round 5 — Cutover (xoá FE cũ)
- Xoá `apps/frontend`, `apps/api`, `apps/backend`, `apps/ai-service`, packages TS-only (ui/shared-types/eslint-config/typescript-config nếu không còn dùng).
- Rewrite `Dockerfile` (multi-stage: build rust-api + dx build rust-web → runtime slim), `docker-compose` (postgres + rust-api).
- CI mới: `cargo fmt --check`, `cargo clippy`, `cargo test`; (tuỳ chọn) build docker.
- README: kiến trúc Rust, creds seed, lệnh chạy.
- Gate cuối: `docker build`, `docker compose config`, smoke e2e (login→pipeline→offer→payslip→assessment).

## 6. Gate chung mỗi round (quản lý chạy)
```
cd apps/rust-api && cargo check && cargo test
cd apps/rust-web  && dx build --platform web   # hoặc trunk build --release
# DB dev: docker exec sentinel-test-pg psql -U blockchain -d postgres -c "CREATE DATABASE ats_rust"
#   DATABASE_URL=postgresql://blockchain:blockchain_main@127.0.0.1:55434/ats_rust
# Smoke: bash scripts/rust-smoke.sh (tạo ở R1-A2/A3)
git commit (quản lý) sau mỗi round
```

## 7. Rủi ro & cách giảm
| Rủi ro | Mức | Giảm thiểu |
|---|---|---|
| Model code-only lỗi compile lặp | Cao | Scaffold compile sẵn; mỗi task phải `cargo check` trước khi bàn giao; cấm refactor ngoài scope |
| `sqlx::query!` cần DB lúc build | Cao | CẤM macro; chỉ dùng `sqlx::query()`/`query_as::<_, T>()` runtime |
| Version Dioxus lệch API | Trung bình | Đọc `docs.rs` đúng version `Cargo.lock`; fallback dioxus 0.6 + trunk |
| Cookie/CSRF same-origin dev khác port | Trung bình | CORS allow credentials + origin allowlist gồm `http://localhost:8080`/`:8090`; test curl |
| Parity response lệch field | Cao | Contract + script so sánh JSON Rust vs TS trên cùng seed DB |
| Payroll/PDF/upload khó | Trung bình | Port công thức 1:1 `payslips.service.ts`; `printpdf`; test bytes %PDF |
| 40 page FE khối lượng lớn | Cao | Chia 3 đợt; page đủ chức năng trước, polish sau |
| Mất demo TS khi cutover | Cao | Chỉ xoá ở Round 5 sau khi parity gate xanh; commit trước khi xoá |

## 8. Định nghĩa Done
- 118 endpoint parity (path/method/status/envelope/field chính) — script kiểm chứng.
- 40 page render + gọi API thật; login/logout/role guard hoạt động.
- `cargo check`, `cargo test`, FE build xanh; Docker build + compose chạy được.
- Không còn thư mục/file FE cũ trong repo: `grep -r "next" apps packages package.json` → 0 (trừ docs lịch sử).
- README + seed creds khớp (`admin@ats.com/password123`).

## 9. Quy ước thiết kế FE (user chốt 2026-12-03)
- Tỉ lệ màu **60/30/10**, chỉ 3 màu chính:
  - **60% — `#F7F5F0` (paper)**: nền page/section/card.
  - **30% — `#1C1C1C` (ink)**: chữ chính, dark button, sidebar.
  - **10% — `#2F6B4F` (accent)**: CHỈ CTA chính, link, active nav, badge trạng thái.
- Ngoại lệ: đỏ `#B3261E` cho lỗi/xoá, xanh success `#2F6B4F` (dùng accent).
- Hiệu ứng nhẹ: transition 150ms ease, hover card lift 1px, focus ring accent; KHÔNG gradient nặng/glassmorphism.
- Video tham chiếu (Facebook reel) không truy cập được từ môi trường agent — nếu có screenshot/mã màu riêng sẽ cập nhật sau.
