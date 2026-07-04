# KE HOACH FIX TOAN BO DU AN ATS RECRUITMENT PREMIUM
# Tong cong: 10 Phase

---

## PHASE 1: DATABASE - BO SUNG MIGRATION HISTORY VA INDEXING
**Trang thai: DA HOAN THANH**
**Do hoan thanh: 100%**

### 1.1 Tao migration file cho Prisma schema hien tai
- Kiem tra toan bo cac model trong `packages/db/prisma/schema.prisma` da duoc sync voi database chua
- Tao Prisma migration mo ta trang thai hien tai cua schema (baseline migration)
- File: `packages/db/prisma/migrations/` - tao migration mới nhất

### 1.2 Bo sung composite indexes cho cac query frequently used
- Them composite index cho `applications` table: `idx_applications_status_jobid` tren (status, job_id)
- Them composite index cho `applications` table: `idx_applications_candidateid` tren (candidate_id)
- Them composite index cho `interviews` table: `idx_interviews_applicationid` tren (application_id)
- Them composite index cho `evaluations` table: `idx_evaluations_applicationid` tren (application_id)
- Them composite index cho `audit_logs` table: `idx_audit_userid_createdat` tren (user_id, created_at)
- Them composite index cho `notifications` table: `idx_notifications_userid_read` tren (user_id, is_read)
- Them composite index cho `payslips` table: `idx_payslips_userid_month_year` tren (user_id, month, year)
- Them composite index cho `leave_requests` table: `idx_leave_requests_userid_status` tren (user_id, status)
- Them composite index cho `posts` table: `idx_posts_status_published` tren (status, published_at)
- Them composite index cho `job_postings` table: `idx_jobs_status_featured` tren (status, is_featured)

### 1.3 Chuyen quiz questions tu hardcoded file sang database
- Tao model `QuizQuestion` trong Prisma schema voi cac truong: id, category, question, options (Json), correctAnswer, explanation
- Tao migration cho model moi
- Cap nhat `tests.service.ts` doc tu database thay vi file static
- Tao seed data cho quiz questions (3 categories: frontend, backend, general)

### 1.4 Cap nhat seed data day du
- Cap nhat `packages/db/prisma/seed.ts` voi du lieu mau da nang cap
- Them mau: interview assignments, evaluations, offers, posts, notifications
- Dam bao seed data phu hop voi schema hien tai

---

## PHASE 2: BACKEND - FIX DTO VALIDATION DAY DU
**Trang thai: DA HOAN THANH**
**Do hoan thanh: 100%**

### 2.1 Tao DTO cho Applications module
- Tao file `apps/backend/src/modules/applications/dto/create-application.dto.ts`
  - Fields: candidateId (string, required), jobId (string, required), notes (string, optional)
  - Su dung class-validator decorators: IsString, IsNotEmpty, IsOptional
- Tao file `apps/backend/src/modules/applications/dto/update-application.dto.ts`
  - Fields: status (ApplicationStatus enum, optional), notes (string, optional), isTalentPool (boolean, optional)
  - Su dung class-validator: IsEnum, IsOptional, IsString, IsBoolean
- Tao file `apps/backend/src/modules/applications/dto/apply-public.dto.ts`
  - Fields: fullName, email, phone, jobId, source
  - Su dung class-validator: IsEmail, IsString, IsNotEmpty
- Cap nhat `applications.controller.ts`: thay `@Body() body: any` thanh typed DTO

### 2.2 Tao DTO cho Candidates module
- Tao file `apps/backend/src/modules/candidates/dto/create-candidate.dto.ts`
  - Fields: fullName (string), email (string, IsEmail), phone (string, optional), source (CandidateSource enum, optional)
- Cap nhat `candidates.controller.ts`: thay `@Body() data: { ... }` thanh typed DTO

### 2.3 Tao DTO cho Users module
- Tao file `apps/backend/src/modules/users/dto/update-user.dto.ts`
  - Fields: role (UserRole enum, optional), isActive (boolean, optional), fullName (string, optional)
- Cap nhat `users.controller.ts`: su dung DTO

### 2.4 Cap nhat Reports module - them RBAC
- Them `@Roles(UserRole.ADMIN, UserRole.HR)` vao ReportsController cho tat ca endpoints
- Them RolesGuard vao ReportsController

---

## PHASE 3: BACKEND - FIX AI MICROSERVICE (FASTAPI)
**Trang thai: DA HOAN THANH**
**Do hoan thanh: 100%**

### 3.1 Cap nhat AI microservice voi logic that su thay vi mock
- Cap nhat `apps/ai-service/main.py`:
  - Them ket noi den HuggingFace Inference API (su dung HF_TOKEN tu env)
  - Parse CV endpoint: goi HuggingFace model de trich xuat thong tin CV
  - Score match endpoint: goi HuggingFace model de danh gia muc do phu hop
  - Them error handling day du
  - Them fallback logic khi HuggingFace API khong kha dung

### 3.2 Cap nhat Dockerfile cho AI service
- Cap nhat `apps/ai-service/Dockerfile`:
  - Them cac dependencies can thiet (httpx, python-dotenv)
  - Them health check
  - Cau hinh ENV vars cho HuggingFace

### 3.3 Them AI service vao docker-compose
- Cap nhat `docker-compose.yml`: them service `ai-service` voi port 5000
- Cap nhat `docker-compose.prod.yml`: them service `ai-service`
- Dam bao backend co the ket noi den ai-service qua Docker network

### 3.4 Cap nhat backend AI service fallback chain
- Dam bao `apps/backend/src/modules/ai/ai.service.ts` co fallback chain day du:
  1. Goi FastAPI microservice truoc
  2. Neu that bai, fallback sang Gemini API
  3. Neu Gemini that bai (quota exceeded), fallback sang HuggingFace
  4. Neu tat ca that bai, tra ve fallback response

---

## PHASE 4: BACKEND - BO SUNG TESTS
**Trang thai: DA HOAN THANH**
**Do hoan thanh: 100%**

### 4.1 Tao unit test cho Auth module
- Tao file `apps/backend/src/modules/auth/auth.service.spec.ts`
  - Test login thanh cong
  - Test login voi mat khau sai
  - Test login voi email khong ton tai
  - Test register thanh cong
  - Test verify email thanh cong
  - Test verify email voi token het han

### 4.2 Tao unit test cho Applications module
- Tao file `apps/backend/src/modules/applications/applications.service.spec.ts`
  - Test create application thanh cong
  - Test create application voi candidate khong ton tai
  - Test update status thanh cong
  - Test get applications voi filter
  - Test apply public voi CV upload

### 4.3 Tao unit test cho AI module
- Tao file `apps/backend/src/modules/ai/ai.service.spec.ts`
  - Test parse CV thanh cong
  - Test parse CV voi du lieu trong
  - Test score match thanh cong
  - Test summarize CV thanh cong
  - Test fallback khi AI service khong kha dung

### 4.4 Cap nhat test cho Jobs module
- Kiem tra va fix `apps/backend/src/modules/jobs/jobs.service.spec.ts`
- Dam bao test chay duoc voi import path dung

### 4.5 Them test configuration
- Cap nhat `apps/backend/package.json` neu can thiet de dam bao `npm test` hoat dong
- Kiem tra Jest configuration trong `apps/backend/jest.config.js` hoac `apps/backend/package.json`

---

## PHASE 5: BACKEND - SECURITY IMPROVEMENTS
**Trang thai: DA HOAN THANH**
**Do hoan thanh: 100%**

### 5.1 Them brute force protection cho login
- Tao file `apps/backend/src/modules/auth/brute-force.guard.ts`
  - Gioi han 5 lan dang nhap that bai trong 15 phut cho moi email
  - Luu trong memory (Map) hoac Redis neu co
  - Sau 5 lan that bai, khoa tai khoan tam thoi 15 phut
- Ap dung vao `POST /auth/login` endpoint

### 5.2 Cap nhat Google OAuth callback URL
- Cap nhat `apps/backend/src/modules/auth/strategies/google.strategy.ts`
  - Thay hardcode `localhost:4000` bang process.env.BACKEND_URL
  - Them validation cho GOOGLE_CLIENT_ID va GOOGLE_CLIENT_SECRET

### 5.3 Them input sanitization
- Kiem tra toan bo cac `@Body() body: any` trong controllers
- Dam bao tat ca deu su dung DTO voi class-validator
- Them global validation pipe neu chua co (da co trong main.ts)

### 5.4 Cap nhat CORS configuration
- Cap nhat `apps/backend/src/main.ts`
  - Su dung CORS_ORIGINS tu environment variable
  - Them whitelist chi tiet cho production

---

## PHASE 6: FRONTEND - OPTIMIZATION VA FIX
**Trang thai: DA HOAN THANH**
**Do hoan thanh: 100%**

### 6.1 Fix hardcoded Vietnamese text - su dung LanguageProvider
- Kiem tra va fix cac trang sau de su dung `t()` function thay vi hardcoded text:
  - `dashboard/jobs/page.tsx`: "Quản lý tin tuyển dụng", "Đăng tin mới", etc.
  - `dashboard/pipeline/page.tsx`: "Pipeline Tuyển dụng", "Hồ sơ mới", etc.
  - `dashboard/interviews/page.tsx`: "Lịch Phỏng Vấn"
  - `dashboard/evaluations/page.tsx`: "Đánh Giá & Phản Hồi"
  - `dashboard/reports/page.tsx`: "Báo Cáo & Thống Kê"
  - `dashboard/admin/page.tsx`: "Quản Trị Hệ Thống"
  - `dashboard/hr/page.tsx`: "Workspace Nhân Sự"
  - `dashboard/interviewer/page.tsx`: "Dashboard Người Phỏng Vấn"
  - `login/page.tsx`: "Đăng nhập", "Email", "Mật khẩu"
  - `portal/page.tsx`: "Cổng Thông Tin Ứng Viên"
  - `portal/status/page.tsx`: "Tra cứu trạng thái"
  - `portal/test/page.tsx`: "Bài kiểm tra năng lực"
- Cap nhat `language-provider.tsx` voi cac key moi neu can thiet

### 6.2 Them loading skeletons cho cac trang
- Tao component `LoadingSkeleton` tai `apps/frontend/src/components/ui/loading-skeleton.tsx`
- Ap dung skeleton loading cho:
  - `dashboard/jobs/page.tsx`
  - `dashboard/pipeline/page.tsx`
  - `dashboard/hr/page.tsx`
  - `dashboard/admin/page.tsx`
  - `dashboard/interviews/page.tsx`
  - `dashboard/reports/page.tsx`

### 6.3 Them pagination cho cac danh sach
- Tao component `Pagination` tai `apps/frontend/src/components/ui/pagination.tsx`
- Ap dung vao:
  - `dashboard/jobs/page.tsx`
  - `dashboard/users/page.tsx`
  - `dashboard/admin/logs/page.tsx`
  - `dashboard/hr/leaves/page.tsx`
  - `dashboard/hr/employees/page.tsx`

### 6.4 Them error handling per route
- Tao error.tsx cho cac route chinh:
  - `apps/frontend/src/app/dashboard/error.tsx`
  - `apps/frontend/src/app/portal/error.tsx`
  - `apps/frontend/src/app/jobs/error.tsx`

### 6.5 Fix next/image optimization
- Thay the cac the `<img>` tag thanh `next/image` Image component:
  - `dashboard/admin/page.tsx`: Avatar hien thi
  - `dashboard/users/page.tsx`: Avatar hien thi
  - `pipeline/candidate-detail-content.tsx`: Avatar hien thi

---

## PHASE 7: FRONTEND - RESPONSIVE VA UX IMPROVEMENTS
**Trang thai: DA HOAN THANH**
**Do hoan thanh: 100%**

### 7.1 Them mobile responsive menu
- Kiem tra va fix `dashboard-layout.tsx`:
  - Dam bao hamburger menu hoat dong tren mobile
  - Dam bao sidebar dong khi chon menu item tren mobile
  - Them overlay khi sidebar mo tren mobile

### 7.2 Them confirmation dialogs thay vi window.confirm
- Thay the `window.confirm()` thanh Dialog component:
  - `dashboard/jobs/page.tsx`: confirm xoa tin tuyen dung
  - `dashboard/pipeline/page.tsx`: confirm xoa ung vien
  - `dashboard/users/page.tsx`: confirm xoa nguoi dung
  - `dashboard/admin/posts/page.tsx`: confirm xoa bai viet

### 7.3 Them toast notification day du
- Kiem tra va them toast error cho tat ca cac catch blocks:
  - `dashboard/hr/page.tsx`: handleCreateJob error
  - `dashboard/hr/leaves/page.tsx`: handleUpdateStatus error
  - `dashboard/hr/payslips/page.tsx`: error handling
  - `dashboard/employee/leaves/page.tsx`: error handling

### 7.4 Them empty state cho tat ca danh sach
- Dam bao moi trang danh sach co empty state voi icon va message huong dan
- Kiem tra:
  - `dashboard/interviews/page.tsx`: da co, kiem tra lai
  - `dashboard/evaluations/page.tsx`: da co
  - `dashboard/my-applications/page.tsx`: kiem tra
  - `dashboard/hr/employees/page.tsx`: kiem tra

---

## PHASE 8: BFF LAYER - IMPROVEMENTS
**Trang thai: DA HOAN THANH**
**Do hoan thanh: 100%**

### 8.1 Them response transformation
- Cap nhat `apps/api/src/app/[[...path]]/route.ts`:
  - Log request/response cho debugging
  - Them request ID (UUID) moi request de truy vet
  - Them timing header (X-Response-Time)

### 8.2 Them caching headers
- Them Cache-Control headers cho public endpoints:
  - `GET /jobs/public` → cache 5 minutes
  - `GET /jobs/public/:id` → cache 5 minutes
  - `GET /reports/*` → no-cache

### 8.3 Fix error handling
- Cap nhat error response format de match voi backend error format
- Them retry logic cho backend connection failures

---

## PHASE 9: DEVOPS - CI/CD VA MONITORING
**Trang thai: DA HOAN THANH**
**Do hoan thanh: 100%**

### 9.1 Tao GitHub Actions workflow
- Tao file `.github/workflows/ci.yml`:
  - Trigger: push to main, pull_request to main
  - Jobs: lint, typecheck, test, build
  - Cache node_modules
  - PostgreSQL service container cho tests

### 9.2 Tao Docker entrypoint day du
- Kiem tra va cap nhat `apps/backend/entrypoint.sh`:
  - Chay prisma migrate deploy
  - Khoi tao database neu can
  - Start NestJS application

### 9.3 Cap nhat docker-compose prod
- Dam bao `docker-compose.prod.yml` co day du services:
  - postgres
  - redis
  - backend
  - api (BFF)
  - frontend
  - ai-service

### 9.4 Them health check monitoring
- Tao file `.github/workflows/health-check.yml`:
  - Cron schedule: moi 5 phut
  - Check backend health endpoint
  - Check frontend health
  - Gui notification neu health check that bai

---

## PHASE 10: DOCUMENTATION VA FINAL REVIEW
**Trang thai: DA HOAN THANH**
**Do hoan thanh: 100%**

### 10.1 Cap nhat README.md
- Cap nhat huong dan cai dat day du
- Them huong dan cau hinh moi truong chi tiet
- Them API endpoints list
- Them dien giai architecture

### 10.2 Tao completion report
- Tong ket toan bo qua trinh fix
- Liệt ke tat ca cac thay doi
- Danh gia do hoan thanh cuoi cung

### 10.3 Final code review
- Kiem tra toan bo code de dam bao:
  - Khong co mock data nao con ton tai (trai nghiem SKILL.md rule 8)
  - Khong co unused imports
  - Khong co unused variables
  - Khong co console.log thua (trai nghiem SKILL.md rule 6 - khong gen comment)
  - Khong co excess code
  - Tat ca connections dung
