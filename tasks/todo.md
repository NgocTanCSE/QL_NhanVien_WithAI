# TODO — Rust port (round 1: foundation)

> Plan: `tasks/plan-rust.md` · Contract: `docs/rust/api-contract.md`
> Model cho 3 agent: `ifm/IFM/K2-Horizon-375B-A23B` (code-only — spec phải sát, không suy luận)
> Quy tắc: KHÔNG sửa apps TS đang chạy; KHÔNG git commit (quản lý commit); mỗi task phải `cargo check` xanh.

## R1-A1 — rust-api scaffold + middleware + auth (owner: rust-api root + auth/middleware)
- [x] `apps/rust-api/Cargo.toml`: axum, tokio(full), serde(derive), serde_json, tower-http(cors,trace,fs),
      sqlx(runtime-tokio,postgres,chrono,uuid), jsonwebtoken, bcrypt, chrono(serde), uuid(v4,serde),
      reqwest(json,rustls), axum-extra(cookie), anyhow, tracing, tracing-subscriber, dotenvy
- [x] `config.rs`: đọc env (DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN=7d, PORT=8080,
      FRONTEND_URL, CORS_ORIGINS, STATIC_DIR); thiếu JWT_SECRET → panic rõ ràng
- [x] `state.rs`: `AppState { db: PgPool, config: Arc<Config> }` (Clone)
- [x] `error.rs`: `AppError{status,message}` + `IntoResponse` → envelope lỗi chuẩn
- [x] `response.rs`: `ok(uri,&impl Serialize)`, `RawResponse` marker, `EnvelopeLayer` map_response
      bọc MỌI 2xx JSON thành `{success:true,data,...,path}`; bỏ qua RawResponse + non-JSON
- [x] `auth/jwt.rs` (HS256 {sub,email,role}, exp), `auth/extractor.rs` (AuthUser: Bearer hoặc cookie
      `ats_access_token`), `auth/roles.rs` (`require_role(user,&[&str])`), `auth/password.rs` (bcrypt)
- [x] `middleware/csrf.rs`: port y hệt `apps/backend/src/common/middleware/csrf.middleware.ts`
      (safe set cookie XSRF-TOKEN; unsafe: cross-site 403 / origin allowlist / cookie-header match /
      no-origin pass) + `csrf_test.rs` 11 case port từ `csrf.middleware.spec.ts`
- [x] `middleware/rate_limit.rs`: port `rate-limit.middleware.ts` (Map TTL 60s, 100 req/IP, 429 envelope)
- [x] `modules/health.rs`: GET /health (status/checks db/memory/uptime/env/version), GET /health/z
- [x] `modules/monitoring.rs`: GET /monitoring/metrics (text prometheus format, counters atomics)
- [x] `modules/mod.rs` + 21 stub `modules/<name>.rs` (`pub fn router() -> Router<AppState>` rỗng)
- [x] `modules/auth.rs` ĐẦY ĐỦ 15 endpoint (đọc `modules/auth/auth.controller.ts` + service + DTOs):
      login/logout/me/register/change-password/forgot-password/reset-password/verify(+JSON)/verify-email
      (google: 2 route RAW redirect — port OAuth2 bằng reqwest: /auth/google, /auth/google/callback)
- [x] `main.rs`: config→pool→migrate(auto)→layers(CORS credentials+explicit origins, trace, csrf,
      rate-limit, envelope)→serve(STATIC_DIR fallback index.html)→404 envelope
- [x] Gate: `cargo check`; `cargo test`; `cargo run` + curl: /health (envelope), POST /auth/login
      (Set-Cookie), GET /auth/me với cookie (200), route staff với token CANDIDATE (403)
- Report: file list + command output + note gì chưa xong

## R1-A2 — db layer (owner: `src/db/**`, `migrations/**`, `src/bin/seed.rs`)
- [x] Sinh `migrations/0001_init.sql` đúng lệnh:
      `npx prisma migrate diff --from-empty --to-schema-datamodel packages/db/prisma/schema.prisma --script`
      (kỳ vọng 20 CREATE TABLE + 12 CREATE TYPE; KHÔNG sửa tay DDL)
- [x] `db/mod.rs`: `pool = PgPoolOptions::new().connect(&DATABASE_URL)`; `pub mod models; pub mod seed;`
      + hàm `run_migrations(pool)` dùng `sqlx::migrate!("./migrations")`
- [x] `db/models/*.rs`: 20 struct FromRow (users, candidates, job_postings, applications, interviews,
      evaluations, offers, assessment_tests, quiz_questions, employee_profiles, leave_requests, payslips,
      onboarding_tasks, notifications, notification_preferences, posts, comments, audit_logs, bulk_cv_jobs,
      + _prisma_migrations) — field snake_case; DECIMAL dùng f64 (SELECT `::float8`); enum để `&'static str`
      constants (ADMIN/HR/...; JobStatus; ApplicationStatus; ...); timestamp NaiveDateTime với custom
      serializer ISO-Z (hàm `ser_iso_z` — R1-A1 export, A2 dùng)
- [x] `db/seed.rs` + `src/bin/seed.rs`: port 1:1 `packages/db/prisma/seed.ts` (4 persona password123,
      15 jobs, candidates/applications aiMatchingScore NULL, employee EMP-0001 15tr, quiz 15 câu,
      leaves/payslips/notifications/audit/comments như seed gốc; bcrypt hash)
- [x] DB dev: `docker exec sentinel-test-pg psql -U blockchain -d postgres -c "CREATE DATABASE ats_rust"`
      → `DATABASE_URL=postgresql://blockchain:blockchain_main@127.0.0.1:55434/ats_rust cargo run --bin seed`
- [x] Gate: migrate chạy trên DB mới; `\dt` = đủ bảng; seed PASS; đếm: users=4, quiz_questions=15,
      employees=1 với EMP-0001; `cargo test db_` xanh
- Report: số bảng/rows + lệnh đã chạy + khác biệt seed so với TS (nếu có)

## R1-A3 — rust-web scaffold (owner: `apps/rust-web/**`, `docs/rust/react2dioxus.md`)
- [x] Cài toolchain: `rustup target add wasm32-unknown-unknown` (đã có); thử
      `cargo install dioxus-cli --locked` (nặng ~10'); nếu fail/quá lâu → fallback `trunk` (đã cài)
      + `dioxus = "0.6"` web-only (ghi rõ lựa chọn vào report)
- [x] Scaffold: index.html, assets/styles.css (Tailwind build-time từ `apps/frontend/src/app/globals.css`
      — copy tokens/keyframes; build: `npx --yes @tailwindcss/cli@4 -i assets/tailwind.css -o assets/app.css
      --content "./src/**/*.rs,./index.html"`; nếu lỗi → CSS tĩnh chép tay, ghi chú)
- [x] `src/api/mod.rs`: fetch wrapper gloo-net — GET/POST/PUT/DELETE JSON; credentials include;
      đọc cookie XSRF-TOKEN qua web-sys → header x-xsrf-token; unwrap `{success,data}`; lỗi → ApiError
      (status, message); 401 → clear ats_user + redirect /login
- [x] `src/auth.rs`: `AuthUser {id,email,role}` localStorage `ats_user`, boot gọi GET /auth/me,
      guard theo role (giống middleware.ts + use-auth.ts)
- [x] `src/router.rs`: 40 route theo plan §4 (route enum + layout); chưa port page → placeholder "Đang port"
- [x] `src/components/`: port `dashboard-layout.tsx` (sidebar+topbar), `public-header.tsx`, `footer.tsx`,
      `ui/*` (button, card, input, label, select, textarea, badge, toast, skeleton, table, progress, modal…)
      giữ NGUYÊN className Tailwind; toast provider đơn giản
- [x] `src/pages/login.rs`: port đầy đủ `apps/frontend/src/app/login/page.tsx` (form login, Google button,
      store ats_user, redirect dashboard) — page mẫu để các page sau theo pattern
- [x] `docs/rust/react2dioxus.md`: cheat sheet (useState→use_signal, useEffect→use_effect,
      react-query→custom hook use_api, fetch→api::get ..., form onSubmit, điều hướng router)
- [x] Gate: `dx build --platform web` (hoặc `trunk build --release`) xanh; `cargo check`; không Next
- Report: toolchain chọn, cấu trúc file, build output, page đã port thật/placeholder
> Scaffold R1 dùng trunk + dioxus 0.6. Login port thật (email/password + Google redirect + lưu ats_user).
> UI kit Tailwind + 36 component + 39 page còn lại = R2-A3. CSS hiện là token tối thiểu (chưa Tailwind build).

## Checkpoint R1 (quản lý)
- [ ] `cargo check` + `cargo test` cả 2 crate
- [ ] DB ats_rust: migrate+seed; curl /health + login + me + 403 role
- [ ] FE build xanh
- [ ] Commit "feat(rust): foundation api+web"
- [ ] Review trước Round 2 (nếu lệch contract → fix trước khi mở rộng)

---

# TODO — Rust port round 2 (BE domain wave 1 + FE public/auth)

> Plan: tasks/plan-rust.md §5 · Contract: docs/rust/api-contract.md
> Model: `ifm/IFM/K2-Horizon-375B-A23B`. KHÔNG sửa file ngoài owner; KHÔNG commit.

## R2-A1 — jobs/candidates/applications/comments/storage
Files: `apps/rust-api/src/modules/{jobs,candidates,applications,comments,storage}.rs`
- [ ] jobs 8 endpoint (public list/detail; HR list/create/update/close; seed data)
- [ ] candidates 11 (CRUD, blacklist, verify send, applications-by-email, check-status, export CSV RAW, view-cv RAW, download-cv RAW)
- [ ] applications 10 (public apply multipart PDF magic-bytes+unlink; apply-with-profile; my; list HR filter status/jobId; detail; update evaluationScore; status; offer-status; analyze AI gọi scoreMatch)
- [ ] comments 3 (list/create/delete own)
- [ ] storage 1 (admin sync — trả message như TS)
- Gate: `cargo check` 0; smoke curl các route chính; không sửa TS

## R2-A2 — interviews/evaluations/offers/tests
Files: `apps/rust-api/src/modules/{interviews,evaluations,offers,tests}.rs`
- [ ] interviews 6 (list staff-only, detail, create+mail log, update, status, delete)
- [ ] evaluations 5 (create/list/average/update/delete)
- [ ] offers 6 (list/create/detail/view RAW/status/delete) — ACCEPTED: transaction tạo User EMPLOYEE (password random) + EmployeeProfile EMP-XXXX retry + OnboardingTask 4 + application HIRED; tempPassword chỉ trả HR/ADMIN
- [ ] tests 6 (create HR; findByApplication staff; GET /tests/{id} public; quiz categories/questions KHÔNG correctAnswer; submit chấm server-side từ answers; duration=30)
- Gate: `cargo check` 0; smoke curl; không sửa TS

## R2-A3 — FE public/auth + portal
Files: `apps/rust-web/**`
- [ ] Port UI kit (button/card/input/label/badge/toast/skeleton/progress) bằng plain CSS tokens (không cần Tailwind build), layout public
- [ ] Pages thật: `/`, `/jobs`, `/jobs/:id` + form apply, `/login` (đã có), `/forgot-password`, `/reset-password`, `/verify-email`, `/auth/callback`, `/auth/verify-pending`, `/portal`, `/portal/test` (query test/category, server chấm), `/portal/status`, `/cookies`, `/privacy`, `/terms`
- [ ] Gọi API thật qua api client; hiển thị loading/error/empty
- Gate: `trunk build` PASS; không Next
