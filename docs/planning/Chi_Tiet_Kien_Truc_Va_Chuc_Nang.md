# Bóc Tách Chi Tiết Kiến Trúc 4 Tầng (BE, FE, API, Data) & Danh Mục Chức Năng Hệ Thống HRMind

> **Dự án**: Hệ thống Quản lý Nhân sự & Tuyển dụng Thông minh Toàn diện (HRMind ATS & HRM)  
> **Kiến trúc**: Clean Turborepo Monorepo (Next.js 15 App Router + BFF + NestJS 10 + FastAPI AI + Prisma ORM)  
> **Cập nhật ngày**: 06/09/2026

---

## MỤC LỤC
1. [Tổng Quan Kiến Trúc Kỹ Thuật Hệ Thống](#1-tổng-quan-kiến-trúc-kỹ-thuật-hệ-thống)
2. [Bóc Tách Tầng Backend (BE Layer)](#2-bóc-tách-tầng-backend-be-layer)
3. [Bóc Tách Tầng Frontend & BFF (FE Layer)](#3-bóc-tách-tầng-frontend--bff-fe-layer)
4. [Bóc Tách Tầng Giao Tiếp API (API Layer)](#4-bóc-tách-tầng-giao-tiếp-api-api-layer)
5. [Bóc Tách Tầng Dữ Liệu & Lưu Trữ (Data Layer)](#5-bóc-tách-tầng-dữ-liệu--lưu-trữ-data-layer)
6. [Đặc Tả Chi Tiết Từng Chức Năng Nghiệp Vụ](#6-đặc-tả-chi-tiết-từng-chức-năng-nghiệp-vụ)

---

## 1. Tổng Quan Kiến Trúc Kỹ Thuật Hệ Thống

HRMind được xây dựng theo mô hình **Modern Enterprise Turborepo Monorepo** phân tầng chặt chẽ, kết hợp hài hòa giữa hệ thống theo dõi tuyển dụng thông minh (ATS) và quản lý nhân sự vận hành cốt lõi (Core HRM):

```
                     [Ứng viên / Nhân viên / HR / Admin]
                                      │
                                      ▼
             [Frontend Web Portal (Next.js 15 App Router) - :3000]
                                      │
                                      ▼
                 [BFF Proxy Layer (apps/api) - Next.js Route]
                     (HttpOnly Cookie, Session Encryption)
                                      │
                                      ▼
                   [Backend Core API (NestJS 10) - :7860]
                   (23 Modules, JWT Auth, RBAC Guards)
                                      │
                     ┌────────────────┴────────────────┐
                     ▼                                 ▼
      [FastAPI AI Service - :8000]           [Redis 7 + BullMQ Queue]
      (httpx → Gemini API; không LangChain/PyMuPDF*)  (Bulk CV Parsing, Mailer)
                     │                                 │
                     └────────────────┬────────────────┘
                                      ▼
                        [PostgreSQL 16 + Prisma ORM]
                        (20 Models, ACID Transactions)
                                      │
                                      ▼
                         [MinIO S3 Compatible Object]
                         (Lưu trữ tệp PDF CV, Hợp đồng)
```

---

## 2. Bóc Tách Tầng Backend (BE Layer)

### 2.1. Ngăn Xếp Công Nghệ (Backend Stack)
- **Framework**: NestJS 10.x, TypeScript 5.4, Node.js 20 LTS
- **AI Microservice**: Python 3.11, FastAPI, pydantic, httpx (gọi Gemini API — *không dùng LangChain/PyMuPDF/pdfplumber, xem "Trạng thái thực tế" ở cuối tài liệu*)
- **ORM**: Prisma Client v5.14+ (type-safe database client sinh tự động từ schema)
- **Hàng đợi & Tác vụ nền**: BullMQ kết hợp Redis 7
- **Bảo mật**: Passport-JWT, Google OAuth 2.0 Strategy, Bcrypt (work factor 10), Helmet, Cookie-Parser, Class-Validator DTOs
- **Interceptors & Filters**:
  - `TransformInterceptor`: Chuẩn hóa toàn bộ dữ liệu trả về theo format `{ success: true, data: T, message?: string }`.
  - `HttpExceptionFilter`: Bắt và format mọi lỗi HTTP, trả về `{ success: false, statusCode, error, message }`.

### 2.2. Danh Mục 23 Module Nghiệp Vụ Backend NestJS (`apps/backend/src/modules/`)

| Nhóm Phân Hệ | Tên Module | Trách Nhiệm & Vai Trò Nghiệp Vụ Cốt Lõi |
|---|---|---|
| **Lõi Nền Tảng & Bảo Mật** | `auth` | Đăng ký, đăng nhập Local/Google OAuth, cấp phát JWT, xác thực email, refresh token |
| | `users` | Quản lý tài khoản, kích hoạt/khóa tài khoản, gán vai trò người dùng |
| | `audit` | Ghi vết hành động (AuditLog) phục vụ thanh tra và an ninh |
| | `prisma` | Quản lý vòng đời kết nối CSDL PostgreSQL qua PrismaService |
| | `mailer` | Xử lý gửi email mẫu (Thư mời phỏng vấn, Offer, phiếu lương, thông báo nghỉ phép) |
| | `storage` | Tải lên và sinh URL truy cập an toàn cho tệp tin CV trên MinIO / AWS S3 |
| | `notifications`| Quản lý thông báo in-app, đánh dấu đã đọc, đẩy thông báo thời gian thực |
| | `health` | Cung cấp điểm cuối `/health` kiểm tra liveness của PostgreSQL, Redis, AI |
| | `monitoring` | Thu thập metrics hiệu năng hệ thống, số lượng request và latency |
| **Tuyển Dụng Thông Minh (ATS)** | `jobs` | Đăng tin tuyển dụng, cấu hình phòng ban, mức lương, yêu cầu kỹ năng |
| | `candidates` | Quản lý hồ sơ ứng viên, gắn nhãn kỹ năng, lịch sử ứng tuyển |
| | `applications` | Tiếp nhận hồ sơ, quản lý pipeline Kanban, chuyển trạng thái ứng tuyển |
| | `interviews` | Lên lịch phỏng vấn, chỉ định người phỏng vấn, tạo link phòng họp |
| | `evaluations` | Phiếu đánh giá Scorecard tiêu chuẩn (Chuyên môn, Giao tiếp, Tư duy) |
| | `offers` | Soạn thảo và phát hành thư mời nhận việc chính thức (Offer Letter) |
| | `tests` | Ngân hàng câu hỏi trắc nghiệm, tạo bài thi Quiz đánh giá năng lực ứng viên |
| | `ai` | Kết nối vi dịch vụ FastAPI: phân tích cú pháp CV, tính matching score |
| **Vận Hành Nhân Sự (HRM)** | `employees` | Quản lý hồ sơ nhân viên, mã định danh `EMP-XXXX`, phòng ban, chức danh |
| | `leaves` | Nộp đơn nghỉ phép, duyệt/từ chối đơn, trừ quỹ ngày phép năm (`leaveBalance`) |
| | `payslips` | Thuật toán tính lương tự động, xuất phiếu lương, kiểm soát Privacy Mode |
| | `posts` | Đăng bài viết bảng tin nội bộ công ty, ghim thông báo quan trọng |
| | `comments` | Thảo luận, phản hồi dưới bài viết bảng tin nội bộ |
| | `reports` | Thống kê số liệu tuyển dụng, chi phí lương, tỷ lệ nghỉ việc |

### 2.3. Cấu Trúc Vi Dịch Vụ AI FastAPI (`apps/ai-service`)
> **(Thực tế — xem mục "TRẠNG thái thực tế" ở cuối):** `requirements.txt` chỉ gồm `fastapi`, `uvicorn[standard]`, `pydantic`, `httpx`. Ba ý bên dưới là thiết kế dự kiến, **chưa được cài đặt thật** (không PyMuPDF, không LangChain, không embedding vector local).
- **CV Extraction Pipeline**: *(dự kiến)* Sử dụng PyMuPDF trích xuất văn bản thô từ tệp PDF/DOCX, loại bỏ khoảng trắng thừa, chuẩn hóa UTF-8.
- **Entity Parsing**: *(dự kiến)* Dùng LangChain Prompt trích xuất có cấu trúc: Thông tin liên lạc, Học vấn, Kinh nghiệm làm việc, Danh mục Kỹ năng (Hard skills, Soft skills).
- **Matching Engine**: *(dự kiến)* So khớp vector ngữ nghĩa giữa CV ứng viên và bản mô tả công việc (Job Description), tính toán độ tương đồng Cosine Similarity (thang điểm 0 - 100).

---

## 3. Bóc Tách Tầng Frontend & BFF (FE Layer)

### 3.1. Frontend Web Portal (Next.js 15 App Router)
- **Công nghệ**: Next.js 15.0, React 19, TypeScript, Tailwind CSS, Shadcn UI, TanStack React Query v5, Zustand, Lucide React, Sonner Toast.
- **Cấu trúc Không Gian Làm Việc (`apps/frontend/src/app/`)**:
  - `(public)/`:
    - `/jobs`: Cổng việc làm công khai, xem danh sách tin tuyển dụng, bộ lọc theo phòng ban/địa điểm.
    - `/jobs/[id]`: Chi tiết công việc, form nộp hồ sơ trực tuyến đính kèm tệp CV PDF.
    - `/auth/login`, `/auth/register`, `/forgot-password`, `/reset-password`: Màn hình xác thực.
    - `/portal/test`: Cổng làm bài Assessment Online (truy cập trực tiếp, xem README mục Online Assessment).
  - `dashboard/`:
    - `/dashboard`: Bảng số liệu tổng quan (Tuyển dụng, nhân sự, đơn chờ duyệt).
    - `/dashboard/pipeline`: Bảng Pipeline 5 stage (Mới, Sàng lọc, Đang duyệt, Phỏng vấn, Mời việc) + 2 trạng thái kết thúc — chuyển stage bằng tab, không kéo thả (không dùng `DndContext`).
    - `/dashboard/jobs`: Quản lý tin tuyển dụng (Tạo mới, chỉnh sửa, đóng tin).
    - `/dashboard/interviews`: Lịch phỏng vấn cá nhân và của cả công ty.
    - `/dashboard/evaluations`: Màn hình chấm điểm Scorecard ứng viên.
    - `/dashboard/employee`: Không gian dành riêng cho nhân viên (Xem hồ sơ, gửi đơn nghỉ phép, xem bảng tin).
    - `/dashboard/payslips`: Tra cứu phiếu lương cá nhân (hiển thị số liệu trực tiếp; **Privacy Mode chưa tồn tại** — xem mục "TRẠNG THÁI THỰC TẾ" cuối tài liệu).
    - `/dashboard/hr/payroll`: Kế toán nhân sự thực hiện chốt công, tính lương tháng và phát hành phiếu lương.
    - `/dashboard/reports`: Báo cáo biểu đồ phễu tuyển dụng, chi phí nhân sự.
    - `/dashboard/settings`: Cấu hình hệ thống, quản trị tài khoản, gán quyền Role.

### 3.2. Tầng Cầu Nối BFF (Backend-for-Frontend - `apps/api`)
- Tiếp nhận các yêu cầu xác thực từ trình duyệt, giao tiếp với Backend NestJS.
- Đóng gói Access Token vào cookie `HttpOnly`, `SameSite=Lax`, `Secure` để ngăn chặn hoàn toàn nguy cơ tấn công đánh cắp mã phiên qua XSS.
- Tự động unwrap cấu trúc `{ success: true, data: [...] }` từ NestJS trả về dữ liệu thuần túy cho client components.

---

## 4. Bóc Tách Tầng Giao Tiếp API (API Layer)

Hệ thống sở hữu hơn 85 API Endpoints phục vụ toàn bộ nghiệp vụ ATS & HRM:

### Ma Trận API Endpoints Trọng Tâm

| Nhóm Nghiệp Vụ | Method | Endpoint Path | Quyền Hạn (Guards) | Mục Đích Xử Lý & Dữ Liệu |
|---|---|---|---|---|
| **Xác thực (Auth)** | `POST` | `/api/v1/auth/login` | Public (Throttler) | Đăng nhập Local (Email, Mật khẩu), trả JWT |
| | `POST` | `/api/v1/auth/google` | Public | Đăng nhập Google OAuth bằng ID Token |
| | ~~`POST`~~ | ~~`/api/v1/auth/refresh`~~ | Public | **KHÔNG tồn tại** (không có endpoint Refresh Token; JWT hết hạn thì đăng nhập lại) |
| | `GET` | `/api/v1/auth/me` | `JwtAuthGuard` | Lấy thông tin tài khoản hiện tại |
| **Tuyển dụng (Jobs)** | `GET` | `/api/v1/jobs` | Public | Lấy danh sách tin tuyển dụng đang mở |
| | `POST` | `/api/v1/jobs` | `Roles(ADMIN, HR)` | Tạo mới tin tuyển dụng (JD, yêu cầu, đãi ngộ) |
| | `PUT` | `/api/v1/jobs/:id` | `Roles(ADMIN, HR)` | Cập nhật thông tin hoặc đóng tin tuyển dụng |
| **Hồ sơ (Applications)**| `POST`| `/api/v1/applications/apply`| Public | Nộp hồ sơ ứng tuyển kèm tệp CV PDF |
| | `GET` | `/api/v1/applications` | `Roles(HR, ADMIN)` | Lấy danh sách ứng viên theo Job / Pipeline stage |
| | `PATCH`| `/api/v1/applications/:id/stage`| `Roles(HR, ADMIN)`| Chuyển ứng viên sang stage mới trên Pipeline (gọi API, không kéo thả giao diện) |
| | `POST` | `/api/v1/applications/bulk-upload`| `Roles(HR)` | Upload file nén ZIP chứa hàng loạt CV |
| **Phỏng vấn (Interviews)**|`POST`| `/api/v1/interviews` | `Roles(HR)` | Lên lịch phỏng vấn, gán phỏng vấn viên |
| | `POST` | `/api/v1/evaluations` | `Roles(INTERVIEWER)` | Nhập phiếu chấm điểm Scorecard ứng viên |
| **Hội nhập (Onboarding)**|`POST`| `/api/v1/offers/:id/accept`| `Roles(CANDIDATE)`| Chấp nhận Offer, kích hoạt chuyển sang Nhân viên |
| | `POST` | `/api/v1/employees` | `Roles(HR, ADMIN)` | Khởi tạo hồ sơ nhân viên, cấp mã `EMP-XXXX` |
| **Nghỉ phép (Leaves)** | `POST` | `/api/v1/leaves` | `Roles(EMPLOYEE)` | Nộp đơn xin nghỉ phép, kiểm tra số dư phép |
| | `PATCH`| `/api/v1/leaves/:id/approve`| `Roles(HR, ADMIN)`| Quản lý phê duyệt đơn nghỉ, trừ quỹ phép năm |
| **Bảng lương (Payroll)**|`POST` | `/api/v1/payslips/calculate`| `Roles(HR, ADMIN)`| Tính toán tự động bảng lương tháng |
| | `GET` | `/api/v1/payslips/my-payslips`| `Roles(EMPLOYEE)` | Tra cứu danh sách phiếu lương cá nhân |
| **Bảng tin (Feed)** | `GET` | `/api/v1/posts` | `JwtAuthGuard` | Lấy danh sách bài viết bảng tin nội bộ |
| | `POST` | `/api/v1/posts` | `JwtAuthGuard` | Đăng bài viết mới lên bảng tin công ty |

---

## 5. Bóc Tách Tầng Dữ Liệu & Lưu Trữ (Data Layer)

### 5.1. Cơ Sở Dữ Liệu Quan Hệ PostgreSQL 16 + Prisma ORM
Schema Prisma định nghĩa 20 models chuẩn hóa phân thành 3 Bounded Contexts:

1. **Context Tuyển Dụng (ATS Domain)**:
   - `Job`: id, title, slug, description, department, location, type, salaryMin, salaryMax, status (`DRAFT`, `PUBLISHED`, `CLOSED`).
   - `Candidate`: id, fullName, email, phone, address, skills (String[]), experienceYears.
   - `Application`: id, jobId, candidateId, status (`APPLIED`, `SCREENING`, `ASSESSMENT`, `INTERVIEW`, `OFFER`, `HIRED`, `REJECTED`), aiScore, notes.
   - `Resume`: id, candidateId, fileUrl, rawText, parsedData (JSON), createdAt.
   - `Interview`: id, applicationId, scheduledAt, location, meetingLink, status (`SCHEDULED`, `COMPLETED`, `CANCELLED`).
   - `Evaluation`: id, interviewId, interviewerId, score, technicalScore, culturalScore, comments, recommendation (`STRONG_HIRE`, `HIRE`, `NO_HIRE`).
   - `Assessment` & `Question`: Bài kiểm tra trắc nghiệm chuyên môn đánh giá ứng viên.
   - `Offer`: id, applicationId, baseSalary, startDate, expiryDate, status (`SENT`, `ACCEPTED`, `DECLINED`).

2. **Context Nhân Sự & Tiền Lương (Core HRM Domain)**:
   - `Employee`: id, employeeCode (`EMP-XXXX`), userId, departmentId, positionId, joinDate, status (`PROBATION`, `ACTIVE`, `SUSPENDED`, `TERMINATED`).
   - `Department` & `Position`: Quản lý sơ đồ cơ cấu tổ chức doanh nghiệp.
   - `LeaveRequest`: id, employeeId, leaveType (`ANNUAL`, `SICK`, `UNPAID`), startDate, endDate, daysCount, reason, status (`PENDING`, `APPROVED`, `REJECTED`).
   - `LeaveBalance`: id, employeeId, year, totalDays (12 ngày chuẩn), usedDays, remainingDays.
   - `Payslip`: id, employeeId, month, year, baseSalary, allowances, deductions, netSalary, status (`DRAFT`, `CONFIRMED`, `PAID`).

3. **Context Hệ Thống & Tương Tác (Platform Domain)**:
   - `User`: id, email, passwordHash, role (`ADMIN`, `HR`, `INTERVIEWER`, `EMPLOYEE`, `CANDIDATE`), isActive.
   - `AuditLog`: id, userId, action, entity, entityId, metadata (JSON), timestamp.
   - `Post` & `Comment`: Bảng tin nội bộ và tương tác nhân viên.
   - `Notification`: Thông báo in-app kèm trạng thái đã đọc (`isRead`).

### 5.2. Bộ Đệm & Lưu Trữ Bổ Trợ
- **Redis 7**:
  - `bull:bulk-cv-queue:*`: Hàng đợi điều phối xử lý trích xuất song song hàng trăm CV.
  - `session:user:*`: Lưu trữ metadata phiên người dùng phục vụ vô hiệu hóa phiên tức thì.
- **MinIO S3**: Lưu trữ an toàn các tệp PDF hồ sơ ứng viên, hợp đồng lao động, phiếu lương xuất bản dạng PDF.

---

## 6. Đặc Tả Chi Tiết Từng Chức Năng Nghiệp Vụ

### Chức Năng 1: Ứng Tuyển & Phân Tích CV Tự Động Bằng Trí Tuệ Nhân Tạo
- **Tác nhân**: Ứng viên (nộp hồ sơ) và Nhà tuyển dụng (theo dõi kết quả).
- **Luồng hoạt động qua 4 tầng**:
  1. *FE*: Ứng viên truy cập `/jobs/senior-backend-engineer`, điền thông tin và tải lên CV PDF.
  2. *API*: Gửi `POST /api/v1/applications/apply` qua FormData.
  3. *BE*: `ApplicationsController` tiếp nhận:
     - Tải tệp CV lên MinIO S3, sinh URL lưu vào bảng `Resume`.
     - Tạo bản ghi `Application` trạng thái `APPLIED`.
     - Đẩy task vào hàng đợi Redis BullMQ gọi sang FastAPI AI Microservice.
  4. *AI Service*: *(thiết kế dự kiến)* Đọc nội dung CV, trích xuất kỹ năng (Node.js, PostgreSQL, Docker) và so khớp với JD vị trí tuyển dụng, tính ra Matching Score (ví dụ: 88/100). **(Thực tế: `requirements.txt` không có PyMuPDF/LangChain/Cosine — xem "TRẠNG THÁI THỰC TẾ" cuối tài liệu.)**
  5. *Data*: Cập nhật `aiScore = 88` vào bảng `applications`.
  6. *FE hiển thị*: Trên bảng Kanban của HR, thẻ ứng viên xuất hiện ở cột "Mới nộp" kèm huy hiệu màu xanh lục "AI Match: 88%".

### Chức Năng 2: Phỏng Vấn Kỹ Thuật & Chấm Điểm Scorecard Chuẩn Hóa
- **Tác nhân**: Nhà tuyển dụng (HR) và Người phỏng vấn (Interviewer).
- **Luồng hoạt động qua 4 tầng**:
  1. *FE*: HR kéo ứng viên sang cột "Phỏng vấn", chọn lịch ngày 10/09 lúc 14:00, chỉ định 2 kỹ sư phỏng vấn.
  2. *API*: Gọi `POST /api/v1/interviews`.
  3. *BE*: Hệ thống gửi email tự động đính kèm lịch Google Calendar cho ứng viên và phỏng vấn viên.
  4. *Trong buổi phỏng vấn*: Người phỏng vấn mở `/dashboard/evaluations`, nhập điểm chuyên môn (4/5), điểm giao tiếp (5/5), nhận xét chi tiết và chọn quyết định đề xuất `HIRE`.
  5. *Data*: Bản ghi `Evaluation` được lưu vào PostgreSQL với khóa ngoại liên kết tới `Interview` và `User`.
  6. *BE tổng hợp*: Tự động tính điểm trung bình gia quyền, thông báo cho HR để chuẩn bị phát hành Offer Letter.

### Chức Năng 3: Chuyển Đổi Ứng Viên Trúng Tuyển Thành Nhân Viên & Onboarding
- **Tác nhân**: Ứng viên (nhận Offer) và Quản lý HR.
- **Luồng hoạt động qua 4 tầng**:
  1. *FE*: Ứng viên đăng nhập cổng portal, xem thư mời nhận việc và bấm "Chấp thuận Offer".
  2. *API*: Gửi `POST /api/v1/offers/:id/accept`.
  3. *BE*: Mở Prisma Transaction:
     - Chuyển trạng thái `Application` thành `HIRED`.
     - Tạo mới một bản ghi trong bảng `Employee` với mã định danh tự sinh `EMP-` + số thứ tự.
     - Cập nhật vai trò tài khoản `User` từ `CANDIDATE` thành `EMPLOYEE`.
     - Khởi tạo bảng hạn mức nghỉ phép `LeaveBalance` với 12 ngày phép tiêu chuẩn trong năm.
  4. *Data*: Lưu trữ thông tin nhân viên mới liên kết với phòng ban và vị trí công tác.
  5. *Notification*: Gửi email chào mừng kèm danh mục tài liệu cần hoàn thiện trong ngày đầu tiên đi làm.

### Chức Năng 4: Tính Toán Lương Tự Động (Privacy Mode — chưa triển khai)
- **Tác nhân**: Kế toán nhân sự (Tính lương) và Nhân viên (Tra cứu phiếu lương).
- **Luồng hoạt động qua 4 tầng**:
  1. *FE*: Kế toán vào `/dashboard/hr/payroll`, chọn kỳ lương Tháng 08/2026 và nhấn "Tính lương toàn công ty".
  2. *API*: Gửi `POST /api/v1/payslips/calculate` kèm `{ month: 8, year: 2026 }`.
  3. *BE*: `PayslipService` quét toàn bộ nhân viên có trạng thái `ACTIVE`:
     - Lấy mức lương cơ sở từ `SalaryStructure`.
     - Quét số ngày nghỉ không lương từ bảng `LeaveRequest` trong tháng 8 để khấu trừ tương ứng.
     - Tự động áp dụng công thức trừ bảo hiểm (BHXH 8%, BHYT 1.5%, BHTN 1%) và thuế TNCN theo biểu lũy tiến từng phần.
     - Sinh các bản ghi `Payslip` trạng thái `CONFIRMED`.
  4. *Tra cứu an toàn*:
     - Nhân viên đăng nhập vào trang `/dashboard/payslips`.
     - *(Thiết kế dự kiến)* Trình duyệt kích hoạt `Privacy Mode Context` mặc định che giấu các con số lương bằng chuỗi `•••••• VND`.
     - **(THỰC TẾ: `PrivacyModeContext` và cơ chế PIN chưa tồn tại trong mã nguồn — trang phiếu lương hiển thị số liệu trực tiếp. Xem mục "TRẠNG THÁI THỰC TẾ" cuối tài liệu.)**

---
## TRẠNG THÁI THỰC TẾ (đã kiểm code)

> Bổ sung sau khi kiểm trực tiếp mã nguồn. Tài liệu phía trên giữ nguyên như tư liệu planning lịch sử; các claim sai quan trọng đã được ghi chú "(thực tế: ...)" ngay tại chỗ.

| Claim trong tài liệu | Thực tế đã kiểm | Bằng chứng |
|---|---|---|
| AI microservice dùng **LangChain, PyMuPDF, pdfplumber, Cosine Similarity** | **KHÔNG** | `apps/ai-service/requirements.txt` chỉ có `fastapi==0.115.0`, `uvicorn[standard]==0.30.0`, `pydantic==2.9.0`, `httpx==0.27.0` |
| Endpoint **`POST /api/v1/auth/refresh`** (đổi Refresh Token) | **KHÔNG tồn tại** | `apps/backend/src/modules/auth/auth.controller.ts` không khai báo route `/auth/refresh` |
| Xác thực email bằng **mã OTP** | **SAI loại** — dùng **link token** (hex 32 byte) | `auth.service.ts` `verifyCandidateEmail(token)` → `/auth/verify?token=...` |
| **Privacy Mode** / `PrivacyModeContext` che lương bằng PIN | **KHÔNG tồn tại** | grep toàn repo: 0 kết quả `PrivacyModeContext` |
| Bảng Kanban **kéo thả** (drag & drop, `DndContext`) | **KHÔNG** — chuyển stage bằng **tab**; @dnd-kit chỉ dùng `useSortable`/`useDroppable` | grep `DndContext` trong `apps/` = 0 |
| 2 file prisma trùng nhau (`apps/backend/prisma` vs `packages/db/prisma`) | Đã xoá nhánh `apps/backend/prisma` (copy thừa, `migration.sql` trùng 100%, không tham chiếu) | `diff` 2 file init = identical |

*(Xem thêm bảng đối chiếu chi tiết tại `docs/planning/Tien_Do_Va_Do_Hoan_Thien_Chi_Tiet.md` → mục "TRẠNG THÁI THỰC TẾ (đã kiểm code)".)*

---
*Tài liệu được biên soạn và bảo chứng bởi Ban Kiến Trúc Kỹ Thuật Dự Án HRMind ATS & HRM.*
