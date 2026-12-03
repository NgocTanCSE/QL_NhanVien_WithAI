# TODO – QL_NhanVien Hackathon

## Phase 0 – Critical Data Flow Fixes (✅ Completed)
- [x] Fixed Frontend `api.ts` — Added response interceptor to unwrap TransformInterceptor response (`{ success: true, data: [...] }` → raw data)
- [x] Fixed BFF Login route (`apps/api/src/app/auth/login/route.ts`) — Handle TransformInterceptor wrapper when extracting `accessToken` and `user` from backend response
- [x] Recompiled `packages/shared-types/src/index.js` — Added missing `EMPLOYEE` in UserRole, `SCREENING`/`HIRED` in ApplicationStatus, added `PostStatus`, `LeaveType`, `LeaveStatus`, `BulkJobStatus` enums
- [x] Recompiled `packages/shared-types/src/index.d.ts` — Synced with `index.ts` source
- [x] Fixed HR page link `/dashboard/hr/employees` → `/dashboard/users` (trang không tồn tại)
- [x] Fixed Settings admin role dropdown — Added `EMPLOYEE` option
- [x] Fixed Users page role cycling — Added `EMPLOYEE` to role cycle list

## Phase 1 – Critical Infrastructure Fixes (✅ Completed)
- [x] Fixed root `.env.example` BACKEND_URL port 4000→7860.
- [x] Regenerated `packages/shared-types/src/index.js` with all 12 enums (EMPLOYEE, SCREENING, HIRED, PostStatus, LeaveType, LeaveStatus, BulkJobStatus).
- [x] Regenerated `packages/shared-types/src/index.d.ts` to match `index.ts` source.
- [x] Removed dead `children` prop from `Spinner` component (`packages/ui/src/spinner.tsx`).
- [x] Deleted redundant `supabase_migration.sql` (trùng lặp Prisma schema).

## Phase 1b – AI API Extensions (✅ Completed)
- [x] Add `/ai/parse-cv` endpoint.
- [x] Add `/ai/score-match` endpoint.
- [x] Updated `AiController` with new routes and guards.

## Phase 2 – Database Migration (✅ Completed)
- [x] Created migration adding tables: posts, employee_profiles, leave_requests, payslips, onboarding_tasks, notifications, audit_logs.
- [x] Added necessary foreign-key constraints.
- [x] Synced schema between `packages/db` and `apps/backend` (xóa dead code schema).

## Phase 3 – Seed Data (✅ Completed)
- [x] Prisma seed script with admin user and sample job posting.
- [x] Emergency web-seed endpoint (POST /seed-data, ADMIN auth required).

## Phase 4 – Tests (✅ Completed)
- [x] Fix broken `jobs.service.spec.ts` (wrong import path).
- [x] Create `interviews.service.spec.ts` (5 test cases)
- [x] Create `candidates.service.spec.ts` (7 test cases)
- [x] Create `posts.service.spec.ts` (5 test cases)
- [x] Create `leaves.service.spec.ts` (5 test cases)
- [x] Create `payslips.service.spec.ts` (4 test cases)
- [x] Create `notifications.service.spec.ts` (7 test cases)
- [x] Existing: auth.service.spec.ts, applications.service.spec.ts, ai.service.spec.ts

## Phase 5 – Export / Bulk-Import (✅ Completed)
- [x] Implemented CSV export for candidates (`GET /candidates/export/csv`).
- [x] Implemented JSON bulk-CV import (`POST /ai/bulk-cv`) with UI dialog.
- [x] Added CSV export UI for recent applications.

## Phase 6 – API Documentation (✅ Completed)
- [x] Swagger configured at `/api-docs` with DocumentBuilder, BearerAuth, tags for all modules.
- [x] Accessible via Backend directly (`http://localhost:7860/api-docs`) or through BFF proxy (`http://localhost:3001/api-docs`).

## Phase 7 – Frontend UI (✅ Completed)
- [x] "Add Candidate" button on Pipeline page with dialog UI.
- [x] Bulk-CV export UI on HR Dashboard.
- [x] Fixed duplicate `useQuery` in HR dashboard page.
- [x] Fixed `next.config.ts` to not ignore build errors.
- [x] `/portal` → kết nối API `GET /candidates/check-status`
- [x] `/portal/status` → kết nối API `GET /applications`, hiển thị timeline thật
- [x] `/dashboard/interviews` → kết nối API `GET /interviews`, hiển thị lịch thật
- [x] `/dashboard/interviewer` → kết nối API `GET /interviews`, hiển thị lịch trình thật
- [x] `/dashboard/evaluations` → kết nối API `GET /interviews`, hiển thị đánh giá thật
- [x] `/dashboard/reports` → kết nối API `GET /reports/dashboard`, `/reports/funnel`, `/reports/sources`
- [x] `/portal/test` → kết nối API `GET /tests/quiz/:category`, có 3 categories (frontend, backend, general)
- [x] ErrorBoundary component → wrap Root Layout + Dashboard Layout
- [x] Dashboard root page: added API stats cards
- [x] HR page: fixed type casting for headcount/deadline
- [x] Jobs page: replaced window.confirm with ConfirmDialog
- [x] Pipeline page: added loading state for candidate creation
- [x] Users page: replaced `<img>` with `next/image`

## Phase 8 – CI/CD & Docker (✅ Completed)
- [x] Docker entrypoint runs `prisma migrate deploy` before starting NestJS.
- [x] Updated prod compose with storage env vars.
- [x] Added seed step in docker-compose.yml (RUN_SEED=true)

## Phase 9 – Backend Improvements (✅ Completed)
- [x] Removed all `(this.prisma as any)` anti-pattern from 15+ service files.
- [x] Fixed ErrorInterceptor architecture (NestInterceptor instead of @Catch).
- [x] Removed duplicate Guard/Decorator files.
- [x] Added RBAC to Interviews, Evaluations, Offers, Tests, Posts controllers.
- [x] Created 10 DTOs with class-validator for input validation.
- [x] Updated 6 controllers to use typed DTOs.
- [x] Added `pdfkit` dependency for payslip PDF export.
- [x] Secured seed endpoint with JWT + ADMIN auth.

## Phase 10 – BFF Layer (✅ Completed)
- [x] Deleted dead `api-docs.ts` (NestJS imports in Next.js).
- [x] Fixed CORS middleware to use environment variable.
- [x] Added PATCH method to catch-all proxy.
- [x] Added `/health` endpoint at BFF level.
- [x] Improved error handling with backend error message passthrough.

## Phase 11 – Shared Types (✅ Completed)
- [x] Added `EMPLOYEE` to `UserRole` enum.
- [x] Added `SCREENING`, `HIRED` to `ApplicationStatus` enum.
- [x] Added `PostStatus`, `LeaveType`, `LeaveStatus`, `BulkJobStatus` enums.

## Phase 12 – AI Service (✅ Completed)
- [x] Updated `.env.example` with correct environment variables.
- [x] Removed unused `OPENAI_API_KEY` reference.
- [x] Added `HF_TOKEN`, `HF_MODEL` to env config.
- [x] Fixed graceful degradation - return None when AI providers fail
- [x] Added `/summarize-cv` endpoint to AI microservice (FastAPI) — accepts `cv_text`, `candidate_name`, `job_title`
- [x] Updated Backend `summarizeCvForHR()` to call AI microservice first, fallback to Gemini/HF

## Phase 13 – Environment Configuration (✅ Completed)
- [x] Created `apps/frontend/.env.example` with NEXT_PUBLIC_API_URL
- [x] Unified Backend port to 7860 (from 4000)
- [x] Fixed docker-compose.yml and docker-compose.prod.yml port mapping
- [x] Fixed BFF Layer fallback URL to 7860
- [x] Added BACKEND_URL env var

## Phase 14 – UI/UX Improvements (✅ Completed)
- [x] Reports page: added error handling
- [x] Admin page: added error handling
- [x] Interviews page: added error handling
- [x] Settings page: added confirm password field

## Phase 15 – Testing Enhancement (✅ Completed)
- [x] Created interviews.service.spec.ts (5 test cases)
- [x] Created candidates.service.spec.ts (7 test cases)
- [x] Created posts.service.spec.ts (5 test cases)
- [x] Created leaves.service.spec.ts (5 test cases)
- [x] Created payslips.service.spec.ts (4 test cases)
- [x] Created notifications.service.spec.ts (7 test cases)
- [x] Added Docker seed step (RUN_SEED=true)
- [x] Fixed image optimization (next/image)

## Phase 16 – Final Cleanup (✅ Completed)
- [x] Deleted redundant `supabase_migration.sql` (trùng lặp Prisma schema)
- [x] Verified Spinner dead prop `children` đã được xóa (hoàn thành từ trước)
- [x] Verified UI package dùng wildcard exports — không cần barrel file
- [x] Verified Swagger đã cấu hình đầy đủ tại `/api-docs`
- [x] Verified all frontend pages handle TransformInterceptor unwrap correctly via api.ts interceptor
- [x] Verified BFF login/logout routes hoạt động đúng
- [x] Verified Auth callback page (decode JWT trực tiếp, không gọi API)
- [x] Verified Portal pages (status, test) hoạt động đúng
- [x] Verified Employee pages (profile, payslips, onboarding, leaves) hoạt động đúng
- [x] Verified Admin pages (logs, posts) hoạt động đúng
- [x] Verified Notification popover hoạt động đúng
- [x] Verified Interviews, Evaluations pages hoạt động đúng

## Phase 16 – Critical Infrastructure Fixes (✅ Completed)
- [x] Fixed root `.env.example` BACKEND_URL port 4000→7860.
- [x] Regenerated `packages/shared-types/src/index.js` with all 12 enums (EMPLOYEE, SCREENING, HIRED, PostStatus, LeaveType, LeaveStatus, BulkJobStatus).
- [x] Regenerated `packages/shared-types/src/index.d.ts` to match `index.ts` source.
- [x] Removed dead `children` prop from `Spinner` component (`packages/ui/src/spinner.tsx`).
- [ ] Delete redundant `supabase_migration.sql` (manual deletion required — not referenced by any code).

## Phase 17 – Swagger Documentation Enhancement (✅ Completed)
- [x] Added `@ApiProperty()` and `@ApiPropertyOptional()` decorators to all 14 DTOs that were missing them:
  - `candidates/dto/send-verification.dto.ts`
  - `comments/dto/create-comment.dto.ts`
  - `posts/dto/create-post.dto.ts`
  - `posts/dto/update-post.dto.ts`
  - `interviews/dto/create-interview.dto.ts`
  - `interviews/dto/update-interview-status.dto.ts`
  - `evaluations/dto/create-evaluation.dto.ts`
  - `employees/dto/update-employee-profile.dto.ts`
  - `leaves/dto/update-leave-status.dto.ts`
  - `leaves/dto/create-leave-request.dto.ts`
  - `offers/dto/update-offer-status.dto.ts`
  - `offers/dto/create-offer.dto.ts`
  - `ai/dto/bulk-cv.dto.ts`
  - `users/dto/create-user.dto.ts`
- [x] Added `@ApiResponse` decorators to key controllers: auth, jobs, applications, health.

## Phase 18 – HF Spaces / Production Deployment Fixes (✅ Completed)
- [x] Fixed API Dockerfile - removed unnecessary prisma generate command
- [x] Updated API next.config.ts - dynamic rewrite URL from BACKEND_URL env
- [x] Fixed ReactQueryDevtools - only shows in development mode
- [x] Updated frontend metadata URL - uses NEXT_PUBLIC_SITE_URL env
- [x] Added binary targets for prisma - includes darwin and windows for local dev
- [x] Updated .env.example - consistent PORT 7860, added HF_SPACE_URL
- [x] Updated sync_to_hf.yml - deploy to multiple HF Spaces
- [x] Created Spacefiles for each service (api, backend, frontend)
- [x] Added formatCurrency utility for Vietnamese VND currency display
- [x] Fixed frontend jobs page - uses proper Vietnamese currency formatting

## Phase 19 – Production Build Fixes (✅ In Progress)
- [ ] Verify turbo build outputs are correctly copied
- [ ] Ensure prisma client is properly generated for production Docker images
- [ ] Test standalone Next.js build for both frontend and API
