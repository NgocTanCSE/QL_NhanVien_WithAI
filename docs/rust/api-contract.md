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

# API CONTRACT (Rust port) — trích từ controllers cũ

Envelope THÀNH CÔNG (mọi route trừ RAW): `{"success":true,"data":<payload>,"timestamp":"<ISO>","path":"<uri>"}`
Envelope LỖI: `{"success":false,"error":{"statusCode":<n>,"message":"<...>","timestamp":"<ISO>","path":"<uri>"}}`
RAW: trả bytes/redirect trực tiếp, KHÔNG bọc envelope (`@Res`).
JWT claims: `{sub,email,role}` — role string (ADMIN/HR/INTERVIEWER/EMPLOYEE/CANDIDATE).
Cookie: `ats_access_token` HttpOnly; CSRF cookie `XSRF-TOKEN` (JS đọc được) + header `x-xsrf-token`.
Guards/Roles: `class:...` = khai ở class; còn lại ở method. Thiếu RolesGuard = chỉ cần đăng nhập.
Khi axum serve FE static (Docker), toàn bộ API nằm dưới prefix `/api` (health/metrics vẫn ở root).

Module | Method | Path | Guards | Roles | Body | Param | Query | Note
--- | --- | --- | --- | --- | --- | --- | --- | ---
ai | POST | `/ai/bulk-cv` | AuthGuard('jwt' | ADMIN,HR | bulkCvDto |  |  | 
ai | POST | `/ai/summarize-cv` | AuthGuard('jwt' | ADMIN,HR | dto |  |  | 
ai | POST | `/ai/parse-cv` | AuthGuard('jwt';AuthGuard('jwt' | ADMIN,HR;ADMIN,HR | dto |  |  | 
ai | POST | `/ai/score-match` | AuthGuard('jwt';AuthGuard('jwt' | ADMIN,HR;ADMIN,HR | dto |  |  | 
applications | POST | `/applications/public/apply` | - | - |  |  |  | 
applications | POST | `/applications/apply-with-profile` | AuthGuard('jwt' | - | jobId |  |  | 
applications | GET | `/applications/my` | AuthGuard('jwt';AuthGuard('jwt' | - |  |  |  | 
applications | GET | `/applications` | AuthGuard('jwt';AuthGuard('jwt' | HR,ADMIN |  |  | jobId,status,pagination | 
applications | GET | `/applications/:id` | AuthGuard('jwt' | HR,ADMIN,INTERVIEWER |  | id |  | 
applications | PUT | `/applications/:id` | AuthGuard('jwt';AuthGuard('jwt' | HR,ADMIN,INTERVIEWER;HR,ADMIN | body | id |  | 
applications | PUT | `/applications/:id/status` | AuthGuard('jwt' | HR,ADMIN | status | id |  | 
applications | PUT | `/applications/:id/talent-pool` | AuthGuard('jwt';AuthGuard('jwt' | HR,ADMIN;HR,ADMIN | isTalentPool | id |  | 
applications | POST | `/applications/:id/analyze` | AuthGuard('jwt' | HR,ADMIN |  | id |  | 
applications | PUT | `/applications/:id/offer-status` | AuthGuard('jwt';AuthGuard('jwt' | HR,ADMIN;HR,ADMIN | status | id |  | 
audit | GET | `/audit/logs` | AuthGuard('jwt' | ADMIN |  |  | limit | 
auth | POST | `/auth/login` | - | - | dto |  |  | 
auth | POST | `/auth/logout` | AuthGuard('jwt' | - |  |  |  | 
auth | GET | `/auth/google` | AuthGuard('jwt' | - |  |  |  | RAW
auth | GET | `/auth/google/callback` | AuthGuard('google' | - |  |  |  | RAW
auth | GET | `/auth/verify` | - | - |  |  | token | RAW
auth | GET | `/auth/verify-email` | - | - |  |  | token | 
auth | GET | `/auth/me` | AuthGuard('jwt' | - |  |  |  | 
auth | POST | `/auth/register` | AuthGuard('jwt';AuthGuard('jwt' | ADMIN | dto |  |  | 
auth | POST | `/auth/change-password` | AuthGuard('jwt';AuthGuard('jwt' | ADMIN | dto |  |  | 
auth | POST | `/auth/forgot-password` | - | - | dto |  |  | 
auth | POST | `/auth/reset-password` | - | - | dto |  |  | 
auth | GET | `/auth/users` | AuthGuard('jwt' | ADMIN |  |  |  | 
auth | GET | `/auth/candidates` | AuthGuard('jwt';AuthGuard('jwt' | ADMIN;ADMIN |  |  |  | 
auth | POST | `/auth/users/:id/role` | AuthGuard('jwt';AuthGuard('jwt' | ADMIN;ADMIN | role | id |  | 
auth | DELETE | `/auth/users/:id` | AuthGuard('jwt' | ADMIN |  | id |  | 
candidates | POST | `/candidates/send-verification` | - | - | dto |  |  | 
candidates | GET | `/candidates/verify-email` | - | - |  |  | token | 
candidates | GET | `/candidates/check-status` | - | - |  |  | email | 
candidates | GET | `/candidates/applications-by-email` | - | - |  |  | email | 
candidates | POST | `/candidates` | AuthGuard('jwt' | HR,ADMIN | data |  |  | 
candidates | GET | `/candidates` | AuthGuard('jwt';AuthGuard('jwt' | HR,ADMIN;HR,ADMIN |  |  | blacklisted,page,limit | 
candidates | GET | `/candidates/export/csv` | AuthGuard('jwt' | HR,ADMIN |  |  |  | RAW
candidates | PUT | `/candidates/:id/blacklist` | AuthGuard('jwt' | HR,ADMIN | reason | id |  | 
candidates | PUT | `/candidates/:id/unblacklist` | AuthGuard('jwt';AuthGuard('jwt' | HR,ADMIN;HR,ADMIN |  | id |  | 
candidates | GET | `/candidates/:id/view-cv` | AuthGuard('jwt';AuthGuard('jwt' | HR,ADMIN;ADMIN,HR,INTERVIEWER |  | id |  | RAW
candidates | GET | `/candidates/:id/download-cv` | AuthGuard('jwt' | HR,ADMIN,INTERVIEWER |  | id |  | RAW
comments | GET | `/comments/application/:applicationId` | AuthGuard('jwt';RolesGuard | ADMIN,HR,INTERVIEWER |  | applicationId |  | 
comments | POST | `/comments` | RolesGuard;RolesGuard | ADMIN,HR,INTERVIEWER;ADMIN,HR,INTERVIEWER | dto |  |  | 
comments | DELETE | `/comments/:id` | RolesGuard | ADMIN,HR,INTERVIEWER |  | id |  | 
employees | GET | `/employees/profile` | AuthGuard('jwt' | - |  |  |  | 
employees | PUT | `/employees/profile` | class:AuthGuard('jwt' | - | dto |  |  | 
employees | GET | `/employees/onboarding` | class:AuthGuard('jwt' | - |  |  |  | 
employees | PUT | `/employees/onboarding/:id` | class:AuthGuard('jwt' | - | isCompleted | id |  | 
employees | GET | `/employees/all-onboarding` | AuthGuard('jwt' | HR,ADMIN |  |  |  | 
employees | POST | `/employees/:id/setup-onboarding` | AuthGuard('jwt' | HR,ADMIN |  | id |  | 
employees | GET | `/employees/admin/all` | AuthGuard('jwt' | HR,ADMIN;HR,ADMIN |  |  |  | 
employees | PUT | `/employees/admin/:id` | AuthGuard('jwt';AuthGuard('jwt' | HR,ADMIN;HR,ADMIN | dto | id |  | 
evaluations | POST | `/evaluations` | AuthGuard('jwt';RolesGuard | ADMIN,HR,INTERVIEWER | dto |  |  | 
evaluations | GET | `/evaluations/application/:applicationId` | RolesGuard;RolesGuard | ADMIN,HR,INTERVIEWER;ADMIN,HR,INTERVIEWER |  | applicationId |  | 
evaluations | GET | `/evaluations/application/:applicationId/average` | RolesGuard;RolesGuard | ADMIN,HR,INTERVIEWER;ADMIN,HR,INTERVIEWER |  | applicationId |  | 
evaluations | PUT | `/evaluations/:id` | RolesGuard;RolesGuard | ADMIN,HR,INTERVIEWER;ADMIN,HR,INTERVIEWER | dto | id |  | 
evaluations | DELETE | `/evaluations/:id` | RolesGuard;RolesGuard | ADMIN,HR,INTERVIEWER;ADMIN,HR |  | id |  | 
health | GET | `/health` | - | - |  |  |  | 
health | GET | `/health/z` | - | - |  |  |  | 
interviews | GET | `/interviews` | AuthGuard('jwt';RolesGuard | ADMIN,HR,INTERVIEWER |  |  | applicationId | 
interviews | GET | `/interviews/:id` | RolesGuard;RolesGuard | ADMIN,HR,INTERVIEWER;ADMIN,HR,INTERVIEWER |  | id |  | 
interviews | POST | `/interviews` | RolesGuard;RolesGuard | ADMIN,HR,INTERVIEWER;ADMIN,HR | dto |  |  | 
interviews | PUT | `/interviews/:id` | RolesGuard;RolesGuard | ADMIN,HR;ADMIN,HR | dto | id |  | 
interviews | PUT | `/interviews/:id/status` | RolesGuard;RolesGuard | ADMIN,HR;ADMIN,HR | dto | id |  | 
interviews | DELETE | `/interviews/:id` | RolesGuard;RolesGuard | ADMIN,HR;ADMIN,HR |  | id |  | 
jobs | GET | `/jobs/public` | - | - |  |  |  | 
jobs | GET | `/jobs/public/:id` | - | - |  | id |  | 
jobs | GET | `/jobs` | AuthGuard('jwt' | HR,ADMIN |  |  | status,pagination | 
jobs | GET | `/jobs/:id` | AuthGuard('jwt' | HR,ADMIN;ADMIN,HR |  | id |  | 
jobs | POST | `/jobs` | AuthGuard('jwt';AuthGuard('jwt' | ADMIN,HR;HR,ADMIN | body |  |  | 
jobs | PUT | `/jobs/:id` | AuthGuard('jwt';AuthGuard('jwt' | HR,ADMIN;HR,ADMIN | body | id |  | 
jobs | POST | `/jobs/:id/clone` | AuthGuard('jwt';AuthGuard('jwt' | HR,ADMIN;HR,ADMIN |  | id |  | 
jobs | DELETE | `/jobs/:id` | AuthGuard('jwt';AuthGuard('jwt' | HR,ADMIN;HR,ADMIN |  | id |  | 
leaves | GET | `/leaves/my-leaves` | AuthGuard('jwt' | - |  |  |  | 
leaves | GET | `/leaves/balance` | class:AuthGuard('jwt' | - |  |  |  | 
leaves | POST | `/leaves` | class:AuthGuard('jwt' | - | dto |  |  | 
leaves | GET | `/leaves/all` | AuthGuard('jwt' | HR,ADMIN |  |  | status,pagination | 
leaves | PUT | `/leaves/:id/status` | AuthGuard('jwt' | HR,ADMIN | dto | id |  | 
monitoring | GET | `/metrics` | - | - |  |  |  | 
notifications | GET | `/notifications` | AuthGuard('jwt' | - |  |  |  | 
notifications | GET | `/notifications/unread-count` | class:AuthGuard('jwt' | - |  |  |  | 
notifications | PUT | `/notifications/mark-all-read` | class:AuthGuard('jwt' | - |  |  |  | 
notifications | PUT | `/notifications/:id/read` | class:AuthGuard('jwt' | - |  | id |  | 
notifications | DELETE | `/notifications/:id` | class:AuthGuard('jwt' | - |  | id |  | 
notifications | GET | `/notifications/preferences` | class:AuthGuard('jwt' | - |  |  |  | 
notifications | PUT | `/notifications/preferences` | class:AuthGuard('jwt' | - | body |  |  | 
offers | GET | `/offers` | RolesGuard | ADMIN,HR |  |  | page,limit | 
offers | POST | `/offers` | RolesGuard | ADMIN,HR | dto |  |  | 
offers | GET | `/offers/:applicationId` | RolesGuard | ADMIN,HR |  | applicationId |  | 
offers | GET | `/offers/:applicationId/view` | class:AuthGuard('jwt' | - |  | applicationId |  | RAW
offers | PUT | `/offers/:applicationId/status` | class:AuthGuard('jwt' | - | dto | applicationId |  | 
offers | DELETE | `/offers/:applicationId` | RolesGuard | ADMIN,HR |  | applicationId |  | 
payslips | GET | `/payslips/my-payslips` | AuthGuard('jwt' | - |  |  |  | 
payslips | POST | `/payslips/:id/view` | class:AuthGuard('jwt' | - |  | id |  | 
payslips | GET | `/payslips/all` | AuthGuard('jwt' | HR,ADMIN |  |  | month,year | 
payslips | GET | `/payslips/:id/export` | AuthGuard('jwt' | HR,ADMIN;HR,ADMIN |  | id |  | RAW
payslips | POST | `/payslips` | AuthGuard('jwt' | HR,ADMIN | body |  |  | 
payslips | POST | `/payslips/generate-monthly` | AuthGuard('jwt' | HR,ADMIN;HR,ADMIN | dto |  |  | 
posts | GET | `/posts` | - | - |  |  | status,pagination | 
posts | GET | `/posts/:id` | - | - |  | id |  | 
posts | POST | `/posts` | AuthGuard('jwt' | ADMIN,HR | dto |  |  | 
posts | PUT | `/posts/:id` | AuthGuard('jwt' | ADMIN,HR;ADMIN,HR | dto | id |  | 
posts | DELETE | `/posts/:id` | AuthGuard('jwt';AuthGuard('jwt' | ADMIN,HR;ADMIN |  | id |  | 
reports | GET | `/reports/dashboard` | AuthGuard('jwt' | ADMIN,HR |  |  |  | 
reports | GET | `/reports/funnel` | class:AuthGuard('jwt' | ADMIN,HR;ADMIN,HR |  |  | jobId | 
reports | GET | `/reports/sources` | class:AuthGuard('jwt' | ADMIN,HR |  |  |  | 
reports | GET | `/reports/system-stats` | class:AuthGuard('jwt' | ADMIN,HR;ADMIN |  |  |  | 
storage | POST | `/storage/admin/sync` | AuthGuard('jwt';AuthGuard('jwt' | HR,ADMIN |  |  |  | 
tests | POST | `/tests` | AuthGuard('jwt' | ADMIN,HR | dto |  |  | 
tests | GET | `/tests/application/:applicationId` | AuthGuard('jwt';AuthGuard('jwt' | ADMIN,HR;ADMIN,HR,INTERVIEWER |  | applicationId |  | 
tests | GET | `/tests/quiz/categories` | AuthGuard('jwt' | ADMIN,HR,INTERVIEWER |  |  |  | 
tests | GET | `/tests/quiz/:category` | - | - |  | category |  | 
tests | GET | `/tests/:id` | - | - |  | id |  | 
tests | PUT | `/tests/:id/submit` | - | - | dto | id |  | 
users | GET | `/users` | AuthGuard('jwt' | ADMIN,HR |  |  | page,limit | 
users | POST | `/users` | class:AuthGuard('jwt' | ADMIN,HR;ADMIN | body |  |  | 
users | PUT | `/users/:id` | class:AuthGuard('jwt' | ADMIN | body | id |  | 
users | DELETE | `/users/:id` | class:AuthGuard('jwt' | ADMIN;ADMIN |  | id |  | 
