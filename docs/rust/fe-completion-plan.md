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

# FE Completion Plan — port nốt chức năng còn thiếu

> Trạng thái framework: **100% Rust** — `apps/rust-web` (Dioxus 0.6 + trunk), 40/40 route,
> 0 file `.ts/.tsx/.js/.jsx/package.json`. Docker image build FE bằng trunk.
>
> Tài liệu này theo dõi phần **chức năng** còn rút gọn so với bản Next.js cũ
> (đã xoá ở commit `d863506`; tham chiếu `git show d863506^:apps/frontend/...`).

## Gap matrix

| # | Route | Chức năng bản Next cũ | Trạng thái Rust | Việc cần làm |
|---|-------|----------------------|-----------------|--------------|
| 1 | `/dashboard/jobs` | Search + filter status/dept, create/edit/delete, status, featured, deadline, copy public link | Chỉ list + create | Full CRUD + filter + deadline/status/featured + link public |
| 2 | `/dashboard/pipeline` | Job filter, search, date filter, stage tabs, create candidate, card cập nhật stage | Chỉ list + filter stage | Thêm job filter/search/date, create candidate, đổi stage trên card |
| 3 | `/dashboard/applications/:id` | Thông tin + CV, AI analysis, status, offer (tạo/accept/reject), assessment (tạo/copy link), comments | Chỉ info + notes/score + AI + xem offer | Port comments/tests/offers/status/CV, AI analysis có cấu trúc |
| 4 | `/dashboard/evaluations` | List interview COMPLETED + form scorecard (3 điểm + note + pass) | Chỉ tra cứu theo applicationId | Port workflow chấm đánh giá |
| 5 | `/dashboard/my-applications` | `/applications/my`, offer detail + accept/reject, trạng thái tiếng Việt | Chỉ list public theo email | Dùng `/applications/my`, port offer accept/reject |
| 6 | `/dashboard/settings` | Tab hồ sơ, thông báo, bảo mật, admin | Chỉ đổi mật khẩu | Port profile + notification prefs + tab admin |
| 7 | `/portal/status` | Pipeline tiến độ theo `applications-by-email` | Chỉ badge trạng thái | Port timeline + CV + trạng thái tiếng Việt |
| 8 | `/dashboard/interviews` | List/calendar, meeting link, assignments | List cơ bản | Thêm meeting link/assignments + toggle list/calendar |
| 9 | `/dashboard/hr` | Create job, bulk AI CV, CSV, duyệt hồ sơ | Có CSV/duyệt, thiếu create + bulk AI | Thêm form tạo job + bulk AI |
| 10 | `/dashboard` | KPI + quick actions | KPI only | Thêm quick actions theo role |
| 11 | Shell | Nav đầy đủ theo role + notification | Nav thiếu nhiều route | Nav role-based đầy đủ |
| 12 | 404 | Trang không tồn tại | Text "Đang port" | Đổi thành trang 404 thật |

## Thứ tự thực hiện

- [x] Audit framework/route
- [x] P0: shell nav + 404 + types
- [x] P0: application detail (comments/tests/offers/status)
- [x] P0: evaluations scorecard
- [x] P0: my-applications offer
- [x] P0: settings tabs
- [x] P1: jobs CRUD
- [x] P1: pipeline filters + create candidate + stage
- [x] P1: portal status timeline
- [x] P2: interviews detail/calendar
- [x] P2: HR create job + bulk AI
- [x] P2: dashboard quick actions
- [x] P2: storage sync (HR employees), ứng viên Google (users), chọn nhân viên khi onboarding
- [x] P2: admin latest users
- [x] Verify: `trunk build --release`, đo overlap/overflow, Docker parity, commit

## Kết quả verify (2026-12-05)

- `apps/rust-api`: `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, 41 test pass.
- `apps/rust-web`: `cargo fmt --check`, `trunk build --release` pass.
- Duyệt **41 route × 12 width** (320→1440): **overflow ngang = 0**.
- Duyệt **41 route × 390/768/1366**: **overlap = 0**.
- Polish layout: bỏ `.card max-width:420px` (chỉ giữ cho card auth), grid KPI/metric/split
  hạ cột theo breakpoint, bảng nhiều cột cuộn ngang trong `.table-wrap`, sửa hàng job card
  và nút filter ở mobile. Quét lại **29 route × 15 width** (320→1920): overflow = 0, overlap = 0.
- Docker `docker compose up --build`: health 200, login 200, parity **PASS=118 FAIL=0**.
- Modal mobile cuộn được; grid inline 1 cột ≤700px; sidebar wrap gọn ≤700px.


## Gate

- `cargo fmt --check` + `trunk build --release` xanh.
- Overlap = 0 / overflow ngang = 0 trên 35 route × 320–1440.
- Docker `docker compose up --build`; parity API PASS=118 FAIL=0.
