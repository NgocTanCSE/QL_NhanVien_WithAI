# KẾ HOẠCH FIX DỰ ÁN QL_NhanVien

## PHASE 1: DATABASE SCHEMA SYNC
- [1.1] Xóa file `apps/backend/prisma/schema.prisma` (dead code, lạc hậu so với `packages/db`)
- [1.2] Cập nhật `packages/shared-types/src/index.ts`: thêm `EMPLOYEE` vào `UserRole`, thêm `SCREENING` và `HIRED` vào `ApplicationStatus`
- [1.3] Cập nhật seed data `packages/db/prisma/seed.ts`: thêm sample candidates, applications, posts, employee profiles

## PHASE 2: BACKEND - LOẠI BỎ `(this.prisma as any)` ANTI-PATTERN
- [2.1] Fix `auth.service.ts`: loại bỏ tất cả `(this.prisma as any)`, dùng `this.prisma` trực tiếp
- [2.2] Fix `candidates.service.ts`: loại bỏ `(this.prisma as any)`
- [2.3] Fix `applications.service.ts`: loại bỏ `(this.prisma as any)`
- [2.4] Fix `jobs.service.ts`: loại bỏ `(this.prisma as any)`
- [2.5] Fix `employees.service.ts`: loại bỏ `(this.prisma as any)`
- [2.6] Fix `leaves.service.ts`: loại bỏ `(this.prisma as any)`
- [2.7] Fix `payslips.service.ts`: loại bỏ `(this.prisma as any)`
- [2.8] Fix `notifications.service.ts`: loại bỏ `(this.prisma as any)`
- [2.9] Fix `audit.service.ts`: loại bỏ `(this.prisma as any)`
- [2.10] Fix `reports.service.ts`: loại bỏ `(this.prisma as any)`
- [2.11] Fix `posts.service.ts`: loại bỏ `(this.prisma as any)`
- [2.12] Fix `app.controller.ts`: loại bỏ `(this.prisma as any)`

## PHASE 3: BACKEND - FIX KIẾN TRÚC & DEAD CODE
- [3.1] Fix `ErrorInterceptor`: chuyển từ `@Catch()` decorator sai thành interceptor đúng (NestInterceptor)
- [3.2] Xóa file trùng lặp `src/auth/guards/roles.guard.ts` và `src/common/decorators/roles.decorator.ts`
- [3.2.1] Kiểm tra tất cả import引用, cập nhật path nếu cần
- [3.3] Fix test `jobs.service.spec.ts`: sửa import path sai từ `../../common/services/prisma.service` sang `../prisma/prisma.service`
- [3.4] Thêm `pdfkit` vào dependencies của `apps/backend/package.json`
- [3.5] Đổi `GET /seed-data` thành POST và thêm authentication check (chỉ ADMIN)
- [3.6] Thêm RBAC `@Roles(UserRole.ADMIN, UserRole.HR)` vào các controller thiếu: InterviewsController, EvaluationsController, OffersController, TestsController, PostsController

## PHASE 4: BACKEND - THÊM DTO VALIDATION
- [4.1] Tạo DTO cho Interviews: `CreateInterviewDto`, `UpdateInterviewStatusDto`
- [4.2] Tạo DTO cho Evaluations: `CreateEvaluationDto`
- [4.3] Tạo DTO cho Offers: `CreateOfferDto`, `UpdateOfferStatusDto`
- [4.4] Tạo DTO cho Posts: `CreatePostDto`, `UpdatePostDto`
- [4.5] Tạo DTO cho Leaves: `CreateLeaveRequestDto`, `UpdateLeaveStatusDto`
- [4.6] Tạo DTO cho Employees: `UpdateEmployeeProfileDto`
- [4.7] Cập nhật các Controller sử dụng DTO thay vì `@Body() body: any`

## PHASE 5: BFF (API LAYER) FIX
- [5.1] Xóa file `apps/api/src/app/api-docs.ts` (dead code, import NestJS vào Next.js)
- [5.2] Fix CORS middleware: dùng environment variable thay vì hardcode `localhost:3000`
- [5.3] Thêm PATCH method vào catch-all proxy
- [5.4] Thêm health check endpoint `/health` tại BFF
- [5.5] Thêm error handling chi tiết hơn cho proxy (trả error message từ backend)

## PHASE 6: FRONTEND - FIX LỖI SYNTAX & TYPE
- [6.1] Fix `dashboard/hr/page.tsx`: xóa duplicate `useQuery` declaration
- [6.2] Fix `next.config.ts`: tắt `ignoreBuildErrors` cho cả ESLint và TypeScript
- [6.3] Kiểm tra và fix các component tái định nghĩa SVG icons

## PHASE 7: AI SERVICE FIX
- [7.1] Cập nhật `.env.example`: thêm `GEMINI_API_KEY`, `HF_TOKEN`, `HF_MODEL`, xóa `OPENAI_API_KEY`
- [7.2] Đảm bảo model default nhất quán giữa code và docker-compose

## PHASE 8: DEVOPS
- [8.1] Cập nhật `docker-compose.prod.yml`: thêm `ai-service` hoặc ghi chú rõ
- [8.2] Đảm bảo Docker entrypoint chạy Prisma migration đúng

---

## TIẾN ĐỘ THỰC HIỆN
- **Phase 1**: ✅ HOÀN THÀNH
- **Phase 2**: ✅ HOÀN THÀNH (15 files, 0 instances remaining)
- **Phase 3**: ✅ HOÀN THÀNH (ErrorInterceptor, xóa dead code, fix test, thêm pdfkit, seed endpoint auth, RBAC 5 controllers)
- **Phase 4**: ✅ HOÀN THÀNH (10 DTOs + 6 Controllers cập nhật)
- **Phase 5**: ✅ HOÀN THÀNH (xóa dead code, fix CORS env-driven, thêm PATCH, health check, error handling)
- **Phase 6**: ✅ HOÀN THÀNH (fix duplicate useQuery, tắt ignoreBuildErrors)
- **Phase 6.1**: ✅ HOÀN THÀNH (7 trang mock → kết nối API thật: portal, portal/status, portal/test (giữ hardcoded quiz), interviews, interviewer, evaluations, reports)
- **Phase 7**: ✅ HOÀN THÀNH (cập nhật .env.example đúng biến môi trường thực tế)
- **Phase 8**: ✅ HOÀN THÀNH (thêm storage env vars vào prod compose)
