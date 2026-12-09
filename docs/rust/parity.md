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

# Rust Parity — 118 route đối chiếu (docs/rust/api-contract.md)

Ngày chạy: 2026-12-03 17:56 UTC · Server: `apps/rust-api` @ HEAD 93d01e4
· Script: `scripts/rust-parity.sh` · Env: `BASE_URL=http://localhost:8082`,
`DATABASE_URL=postgresql://blockchain:blockchain_main@127.0.0.1:55434/ats_rust`,
`JWT_SECRET=dev-secret`, `PORT=8082`, không `GEMINI_API_KEY`, không `TOKEN`.

## Cách đọc kết quả

- Script parse bảng trong `docs/rust/api-contract.md`, thay `{param}`/`:id`
  bằng `APP_ID` (env `APP_ID` → psql qua `DATABASE_URL` nếu có → all-zeros
  UUID; lúc chạy chưa có psql → dùng
  `00000000-0000-0000-0000-000000000000`).
- Gọi curl tới `$BASE_URL` (mặc định `http://localhost:8082`), in
  `METHOD PATH -> HTTP`.
- Token Bearer qua env `TOKEN`. Lúc chạy chưa đặt → route có Guards
  (AuthGuard/RolesGuard) PASS khi trả 401|403; route public PASS khi trả
  2xx|302|400|422.
- RAW = route trả bytes/redirect không envelope — script in cờ `!RAW`,
  đối chiếu visual thủ công.
- 404 body `Cannot find <uri>` = STUB (module router trống); 404 message
  riêng = route tồn tại, resource không có (PASS).

## Gate (R2-A2 — AI module)

| Check | Kết quả |
| --- | --- |
| `cargo check` (apps/rust-api) | 0 error (1 warning unused dep `axum-extra` có sẵn trước) |
| `cargo test` | 38 passed, 0 failed |
| Smoke: login admin (`admin@ats.com`/`password123`) | HTTP 200, cookie `ats_access_token` |
| Smoke: `POST /ai/bulk-cv {"jobs":[]}` (có cookie) | HTTP 200 `{"success":true,"data":{"queuedJobIds":[]},...}` |
| Smoke: `POST /ai/score-match` thiếu `GEMINI_API_KEY` | HTTP 503 `{"success":false,"error":{"statusCode":503,"message":"AI chua cau hinh",...}}` |

### Smoke log (verbatim)

```
login HTTP 200
token: eyJ0eXAiOiJKV1QiLCJhbGciO... len=217
--- bulk-cv (cookie jar) ---
{"data":{"queuedJobIds":[]},"path":"/ai/bulk-cv","success":true,"timestamp":"2026-12-03T17:53:54.688Z"}
HTTP 200
--- score-match no key (bearer) ---
{"error":{"message":"AI chua cau hinh","path":"","statusCode":503,"timestamp":"2026-12-03T17:53:54.702Z"},"success":false}
HTTP 503
```

## Tóm tắt lần chạy đầu (2026-12-03, trước khi port 8 module)

```
PASS=78 STUB=40 RATE=0 RAW=8 FAIL=0   (118 route)
```

- 78 route PASS (66 auth đúng 401/403 + 12 public/RAW/redirect đúng behavior).
- 40 route STUB — 8 module chưa port router: audit, employees, leaves,
  notifications, payslips, posts, reports, users.
- 8 route RAW — đều PASS (redirect/bytes), cần đối chiếu visual:
  `/auth/google`, `/auth/google/callback`, `/auth/verify`,
  `/candidates/export/csv`, `/candidates/:id/view-cv`,
  `/candidates/:id/download-cv`, `/offers/:applicationId/view`,
  `/payslips/:id/export`.

## Bảng trạng thái 21 module/page

| # | Module | Route | Trạng thái | Chi tiết |
| --- | --- | --- | --- | --- |
| 1 | ai | 4 | ✅ 4/4 PASS | 4 route ADMIN/HR → 401 đúng (không token) |
| 2 | applications | 10 | ✅ 10/10 PASS | bao gồm `/applications/:id/analyze` (Gemini) |
| 3 | audit | 1 | ✅ 1/1 PASS | `/audit/logs` (ADMIN) |
| 4 | auth | 15 | ✅ 15/15 PASS | OAuth `/auth/google` 503 (chưa config), callback 302 |
| 5 | candidates | 11 | ✅ 11/11 PASS | export-csv + view-cv/download-cv RAW PASS |
| 6 | comments | 3 | ✅ 3/3 PASS | |
| 7 | employees | 8 | ✅ 8/8 PASS | profile/onboarding/admin |
| 8 | evaluations | 5 | ✅ 5/5 PASS | |
| 9 | health | 2 | ✅ 2/2 PASS | `/health`, `/health/z` |
| 10 | interviews | 6 | ✅ 6/6 PASS | |
| 11 | jobs | 8 | ✅ 8/8 PASS | |
| 12 | leaves | 5 | ✅ 5/5 PASS | my-leaves/balance/create/all/status |
| 13 | monitoring | 1 | ✅ 1/1 PASS | `/metrics` |
| 14 | notifications | 7 | ✅ 7/7 PASS | list/unread/prefs/read/delete |
| 15 | offers | 6 | ✅ 6/6 PASS | `/offers/:id/view` RAW PASS |
| 16 | payslips | 6 | ✅ 6/6 PASS | payroll VN + export PDF |
| 17 | posts | 5 | ✅ 5/5 PASS | CRUD + `?status=ALL` cho admin |
| 18 | reports | 4 | ✅ 4/4 PASS | dashboard/funnel/sources/system-stats |
| 19 | storage | 1 | ✅ 1/1 PASS | `/storage/admin/sync` |
| 20 | tests | 6 | ✅ 6/6 PASS | `/tests/quiz/categories` PASS — deviation: contract ghi guard nhưng TS/Rust KHÔNG guard |
| 21 | users | 4 | ✅ 4/4 PASS | CRUD + role/active |
| | **Tổng** | **118** | **118 ✅ / 0 ⬜** | **FAIL=0 RATE=0 RAW=8** |

## Chi tiết từng route — lần chạy đầu (verbatim, trước khi port 8 module)

```
[parity] BASE_URL=http://localhost:8082 APP_ID=00000000-0000-0000-0000-000000000000 TOKEN=<unset>
METHOD  PATH                                           HTTP  STATUS
------------------------------------------------------------------------------------------------------
POST    /ai/bulk-cv                                    ->   401  [PASS] (expect 401|403)
POST    /ai/summarize-cv                               ->   401  [PASS] (expect 401|403)
POST    /ai/parse-cv                                   ->   401  [PASS] (expect 401|403)
POST    /ai/score-match                                ->   401  [PASS] (expect 401|403)
POST    /applications/public/apply                     ->   400  [PASS] (expect 2xx|302|400|422)
POST    /applications/apply-with-profile               ->   401  [PASS] (expect 401|403)
GET     /applications/my                               ->   401  [PASS] (expect 401|403)
GET     /applications                                  ->   401  [PASS] (expect 401|403)
GET     /applications/00000000-0000-0000-0000-000000000000 ->   401  [PASS] (expect 401|403)
PUT     /applications/00000000-0000-0000-0000-000000000000 ->   401  [PASS] (expect 401|403)
PUT     /applications/00000000-0000-0000-0000-000000000000/status ->   401  [PASS] (expect 401|403)
PUT     /applications/00000000-0000-0000-0000-000000000000/talent-pool ->   401  [PASS] (expect 401|403)
POST    /applications/00000000-0000-0000-0000-000000000000/analyze ->   401  [PASS] (expect 401|403)
PUT     /applications/00000000-0000-0000-0000-000000000000/offer-status ->   401  [PASS] (expect 401|403)
GET     /audit/logs                                    ->   404  [STUB] (expect 401|403)
POST    /auth/login                                    ->   422  [PASS] (expect 2xx|302|400|422)
POST    /auth/logout                                   ->   401  [PASS] (expect 401|403)
GET     /auth/google                                   ->   503  [PASS] !RAW (expect 302|503)
GET     /auth/google/callback                          ->   302  [PASS] !RAW (expect 302|503)
GET     /auth/verify                                   ->   302  [PASS] !RAW (expect 2xx|302|400|422)
GET     /auth/verify-email                             ->   400  [PASS] (expect 2xx|302|400|422)
GET     /auth/me                                       ->   401  [PASS] (expect 401|403)
POST    /auth/register                                 ->   401  [PASS] (expect 401|403)
POST    /auth/change-password                          ->   401  [PASS] (expect 401|403)
POST    /auth/forgot-password                          ->   422  [PASS] (expect 2xx|302|400|422)
POST    /auth/reset-password                           ->   422  [PASS] (expect 2xx|302|400|422)
GET     /auth/users                                    ->   401  [PASS] (expect 401|403)
GET     /auth/candidates                               ->   401  [PASS] (expect 401|403)
POST    /auth/users/00000000-0000-0000-0000-000000000000/role ->   401  [PASS] (expect 401|403)
DELETE  /auth/users/00000000-0000-0000-0000-000000000000 ->   401  [PASS] (expect 401|403)
POST    /candidates/send-verification                  ->   422  [PASS] (expect 2xx|302|400|422)
GET     /candidates/verify-email                       ->   400  [PASS] (expect 2xx|302|400|422)
GET     /candidates/check-status                       ->   200  [PASS] (expect 2xx|302|400|422)
GET     /candidates/applications-by-email              ->   200  [PASS] (expect 2xx|302|400|422)
POST    /candidates                                    ->   401  [PASS] (expect 401|403)
GET     /candidates                                    ->   401  [PASS] (expect 401|403)
GET     /candidates/export/csv                         ->   401  [PASS] !RAW (expect 401|403)
PUT     /candidates/00000000-0000-0000-0000-000000000000/blacklist ->   401  [PASS] (expect 401|403)
PUT     /candidates/00000000-0000-0000-0000-000000000000/unblacklist ->   401  [PASS] (expect 401|403)
GET     /candidates/00000000-0000-0000-0000-000000000000/view-cv ->   401  [PASS] !RAW (expect 401|403)
GET     /candidates/00000000-0000-0000-0000-000000000000/download-cv ->   401  [PASS] !RAW (expect 401|403)
GET     /comments/application/00000000-0000-0000-0000-000000000000 ->   401  [PASS] (expect 401|403)
POST    /comments                                      ->   401  [PASS] (expect 401|403)
DELETE  /comments/00000000-0000-0000-0000-000000000000 ->   401  [PASS] (expect 401|403)
GET     /employees/profile                             ->   404  [STUB] (expect 401|403)
PUT     /employees/profile                             ->   404  [STUB] (expect 401|403)
GET     /employees/onboarding                          ->   404  [STUB] (expect 401|403)
PUT     /employees/onboarding/00000000-0000-0000-0000-000000000000 ->   404  [STUB] (expect 401|403)
GET     /employees/all-onboarding                      ->   404  [STUB] (expect 401|403)
POST    /employees/00000000-0000-0000-0000-000000000000/setup-onboarding ->   404  [STUB] (expect 401|403)
GET     /employees/admin/all                           ->   404  [STUB] (expect 401|403)
PUT     /employees/admin/00000000-0000-0000-0000-000000000000 ->   404  [STUB] (expect 401|403)
POST    /evaluations                                   ->   401  [PASS] (expect 401|403)
GET     /evaluations/application/00000000-0000-0000-0000-000000000000 ->   401  [PASS] (expect 401|403)
GET     /evaluations/application/00000000-0000-0000-0000-000000000000/average ->   401  [PASS] (expect 401|403)
PUT     /evaluations/00000000-0000-0000-0000-000000000000 ->   401  [PASS] (expect 401|403)
DELETE  /evaluations/00000000-0000-0000-0000-000000000000 ->   401  [PASS] (expect 401|403)
GET     /health                                        ->   200  [PASS] (expect 2xx|302|400|422)
GET     /health/z                                      ->   200  [PASS] (expect 2xx|302|400|422)
GET     /interviews                                    ->   401  [PASS] (expect 401|403)
GET     /interviews/00000000-0000-0000-0000-000000000000 ->   401  [PASS] (expect 401|403)
POST    /interviews                                    ->   401  [PASS] (expect 401|403)
PUT     /interviews/00000000-0000-0000-0000-000000000000 ->   401  [PASS] (expect 401|403)
PUT     /interviews/00000000-0000-0000-0000-000000000000/status ->   401  [PASS] (expect 401|403)
DELETE  /interviews/00000000-0000-0000-0000-000000000000 ->   401  [PASS] (expect 401|403)
GET     /jobs/public                                   ->   200  [PASS] (expect 2xx|302|400|422)
GET     /jobs/public/00000000-0000-0000-0000-000000000000 ->   404  [PASS] (expect 2xx|302|400|422)
GET     /jobs                                          ->   401  [PASS] (expect 401|403)
GET     /jobs/00000000-0000-0000-0000-000000000000     ->   401  [PASS] (expect 401|403)
POST    /jobs                                          ->   401  [PASS] (expect 401|403)
PUT     /jobs/00000000-0000-0000-0000-000000000000     ->   401  [PASS] (expect 401|403)
POST    /jobs/00000000-0000-0000-0000-000000000000/clone ->   401  [PASS] (expect 401|403)
DELETE  /jobs/00000000-0000-0000-0000-000000000000     ->   401  [PASS] (expect 401|403)
GET     /leaves/my-leaves                              ->   404  [STUB] (expect 401|403)
GET     /leaves/balance                                ->   404  [STUB] (expect 401|403)
POST    /leaves                                        ->   404  [STUB] (expect 401|403)
GET     /leaves/all                                    ->   404  [STUB] (expect 401|403)
PUT     /leaves/00000000-0000-0000-0000-000000000000/status ->   404  [STUB] (expect 401|403)
GET     /metrics                                       ->   200  [PASS] (expect 2xx|302|400|422)
GET     /notifications                                 ->   404  [STUB] (expect 401|403)
GET     /notifications/unread-count                    ->   404  [STUB] (expect 401|403)
PUT     /notifications/mark-all-read                   ->   404  [STUB] (expect 401|403)
PUT     /notifications/00000000-0000-0000-0000-000000000000/read ->   404  [STUB] (expect 401|403)
DELETE  /notifications/00000000-0000-0000-0000-000000000000 ->   404  [STUB] (expect 401|403)
GET     /notifications/preferences                     ->   404  [STUB] (expect 401|403)
PUT     /notifications/preferences                     ->   404  [STUB] (expect 401|403)
GET     /offers                                        ->   401  [PASS] (expect 401|403)
POST    /offers                                        ->   401  [PASS] (expect 401|403)
GET     /offers/00000000-0000-0000-0000-000000000000   ->   401  [PASS] (expect 401|403)
GET     /offers/00000000-0000-0000-0000-000000000000/view ->   401  [PASS] !RAW (expect 401|403)
PUT     /offers/00000000-0000-0000-0000-000000000000/status ->   401  [PASS] (expect 401|403)
DELETE  /offers/00000000-0000-0000-0000-000000000000   ->   401  [PASS] (expect 401|403)
GET     /payslips/my-payslips                          ->   404  [STUB] (expect 401|403)
POST    /payslips/00000000-0000-0000-0000-000000000000/view ->   404  [STUB] (expect 401|403)
GET     /payslips/all                                  ->   404  [STUB] (expect 401|403)
GET     /payslips/00000000-0000-0000-0000-000000000000/export ->   404  [STUB] !RAW (expect 401|403)
POST    /payslips                                      ->   404  [STUB] (expect 401|403)
POST    /payslips/generate-monthly                     ->   404  [STUB] (expect 401|403)
GET     /posts                                         ->   404  [STUB] (expect 2xx|302|400|422)
GET     /posts/00000000-0000-0000-0000-000000000000    ->   404  [STUB] (expect 2xx|302|400|422)
POST    /posts                                         ->   404  [STUB] (expect 401|403)
PUT     /posts/00000000-0000-0000-0000-000000000000    ->   404  [STUB] (expect 401|403)
DELETE  /posts/00000000-0000-0000-0000-000000000000    ->   404  [STUB] (expect 401|403)
GET     /reports/dashboard                             ->   404  [STUB] (expect 401|403)
GET     /reports/funnel                                ->   404  [STUB] (expect 401|403)
GET     /reports/sources                               ->   404  [STUB] (expect 401|403)
GET     /reports/system-stats                          ->   404  [STUB] (expect 401|403)
POST    /storage/admin/sync                            ->   401  [PASS] (expect 401|403)
POST    /tests                                         ->   401  [PASS] (expect 401|403)
GET     /tests/application/00000000-0000-0000-0000-000000000000 ->   401  [PASS] (expect 401|403)
GET     /tests/quiz/categories                         ->   200  [PASS] (expect 2xx|400|422)
GET     /tests/quiz/00000000-0000-0000-0000-000000000000 ->   404  [PASS] (expect 2xx|302|400|422)
GET     /tests/00000000-0000-0000-0000-000000000000    ->   200  [PASS] (expect 2xx|302|400|422)
PUT     /tests/00000000-0000-0000-0000-000000000000/submit ->   422  [PASS] (expect 2xx|302|400|422)
GET     /users                                         ->   404  [STUB] (expect 401|403)
POST    /users                                         ->   404  [STUB] (expect 401|403)
PUT     /users/00000000-0000-0000-0000-000000000000    ->   404  [STUB] (expect 401|403)
DELETE  /users/00000000-0000-0000-0000-000000000000    ->   404  [STUB] (expect 401|403)
------------------------------------------------------------------------------------------------------
PASS=78 STUB=40 RATE=0 RAW=8 FAIL=0
NOTE: 8 route RAW (bytes/redirect, không envelope) — đối chiếu visual thủ công.
```

## Ghi chú / deviation

- AI module port Gemini trực tiếp (không qua AI microservice FastAPI, không
  retry multi-model/multi-version như TS).
- `POST /ai/bulk-cv` chỉ sinh UUIDv4 làm `queuedJobIds` — không worker
  (bullmq/redis ở TS).
- `/ai/parse-cv` và `/ai/score-match`: AI lỗi → trả response fallback
  (rỗng / score 0) giống TS; `/ai/summarize-cv`: AI lỗi → 502.
- Thiếu `GEMINI_API_KEY` → 503 `"AI chua cau hinh"` (parse-cv, summarize-cv,
  score-match). `/applications/:id/analyze` trả 400 `"AI chưa cấu hình"`
  (port pattern applications.rs — giữ nguyên).
- Lần chạy đầu script ghi 12 FAIL 405 — bug script (thiếu `-X "$method"` cho
  nhánh POST/PUT, PUT bị gửi thành POST); đã fix, chạy lại FAIL=0.
- 40 STUB là scope các module còn lại (round sau) — không phải lỗi ai.rs.

## Update 2026-12-04 — port nốt 8 module + parity cuối
- 8 module còn stub đã port: audit, employees, leaves, notifications, payslips, posts, reports, users (40 endpoint)
- Payroll VN: ngày thực tháng, BHXH 8% + BHYT 1.5% + BHTN 1%, PIT 5 bậc, giảm trừ 11tr; export PDF thật (%PDF)
- Rate-limit có env knob `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_SEC` (mặc định 100/60s) để test parity
- **Kết quả parity cuối: PASS=118 STUB=0 RATE=0 RAW=8 FAIL=0** (server PORT=8082, DB ats_rust, token admin)
- Smoke bổ sung: POST /payslips/generate-monthly → tạo 5 phiếu; GET /reports/dashboard + /reports/funnel OK

## Cutover 2026-12-04
- Đã xoá toàn bộ stack TS: `apps/frontend`, `apps/api`, `apps/backend`, `apps/ai-service`, `packages/*`.
- Repo còn đúng 2 app Rust: `apps/rust-api` + `apps/rust-web`.
- Deploy artifact chính thức: `Dockerfile`, `docker-compose.yml`, `.github/workflows/ci.yml`.
- Schema Prisma giữ làm tham chiếu tại `docs/rust/schema.prisma`.
- Docker compose smoke: `docker compose up --build` (API tự migrate + tự seed khi DB trống)
  → health 200, login 200, SPA `/` và `/dashboard/users` 200, CSS/WASM 200, parity trên container **PASS=118 FAIL=0**.

## Final gate 2026-12-05
- `cargo fmt --check` PASS cho cả `apps/rust-api` và `apps/rust-web` (đã thêm vào CI).
- `cargo test`: **41 passed, 0 failed** (thêm test `text_response` giữ đúng status 404 + 2 test CSRF same-origin).
- Docker image self-contained: stage `web-builder` (trunk 0.22.2) build FE → `/app/web`;
  compose không còn mount `dist`; smoke health/login/SPA/CSS/WASM đều 200.
- E2E seed thật: login admin/hr/employee; employee bị 403 ở `/users`, `/audit/logs`;
  tạo đơn nghỉ → HR duyệt → balance cập nhật; đổi application status rồi restore;
  export payslip PDF magic `%PDF-1.4`.
- Fix bug: `text_response` trước đây bỏ qua status (404 thành 200) — đã sửa + test.
- **Một lệnh Docker**: `docker compose up --build` tự migrate + tự seed khi `users` trống
  (`AUTO_SEED=true`); không cần chạy `trunk`, `cargo` hay `seed` bên ngoài.
  PG không expose ra host (debug bằng `docker compose exec postgres psql ...`).
- Parity trên stack Docker: `BASE_URL=http://localhost:8080/api RATE_LIMIT_MAX=100000 docker compose up -d`
  → **PASS=118 FAIL=0**. Mặc định 100 req/phút sẽ khiến script parity 118 request bị 21 RATE (không FAIL).
- Static mode: FE ở root, API nest dưới `/api` để tránh trùng route `/jobs`; health/metrics vẫn root.
  `SERVE_STATIC=false` cho dev/parity API-only.
