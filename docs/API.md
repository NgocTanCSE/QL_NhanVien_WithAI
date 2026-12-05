# ATS API

Backend API viết bằng Rust (axum 0.8 + SQLx). Contract đầy đủ 118 endpoint nằm tại
[`docs/rust/api-contract.md`](rust/api-contract.md). Repo không còn Swagger UI.

## Base URL

| Môi trường | URL |
|---|---|
| Dev (API-only) | `http://localhost:8080` — path gốc |
| Docker (API + FE) | `http://localhost:8080/api` — FE ở root |
| FE static | cùng origin, API prefix `/api` |

## Auth

- JWT HS256, cookie `ats_access_token` (HttpOnly, SameSite=Lax).
- Mutation cần header `x-xsrf-token` khớp cookie `XSRF-TOKEN` (CSRF double-submit).
- `Authorization: Bearer <token>` cũng được chấp nhận cho client không dùng cookie.
- RBAC: `ADMIN`, `HR`, `INTERVIEWER`, `EMPLOYEE`.

## Response envelope

Thành công:

```json
{ "success": true, "data": {}, "timestamp": "2026-12-04T00:00:00.000Z", "path": "/jobs" }
```

Lỗi:

```json
{
  "success": false,
  "error": { "statusCode": 404, "message": "...", "timestamp": "...", "path": "/jobs/..." }
}
```

Ngoại lệ: 8 route RAW (export PDF/CSV, redirect OAuth, CV download) trả bytes/redirect
trực tiếp, không bọc envelope — xem danh sách trong contract.

## Nhóm endpoint

`auth` · `users` · `jobs` · `candidates` · `applications` · `interviews` · `evaluations`
· `offers` · `tests` · `comments` · `employees` · `leaves` · `payslips` · `onboarding`
· `notifications` · `posts` · `reports` · `audit` · `storage` · `ai` · `health/metrics`.
