---
title: ATS Backend
emoji: 🚀
colorFrom: indigo
colorTo: blue
sdk: docker
app_port: 7860
app_file: apps/backend/Dockerfile
dockerfile: apps/backend/Dockerfile
---

# ATS Recruitment Premium - AI-Powered Platform 🚀

![ATS Platform](https://visionary-nst4.onrender.com/dashboard/hr)
*(Bản demo trực tiếp cho FPT Hackathon)*

Hệ thống Quản trị Tuyển dụng (ATS) thế hệ mới tích hợp Trí tuệ nhân tạo (Gemini AI), giúp tự động hóa quy trình sàng lọc hồ sơ, chấm điểm ứng viên và tối ưu hóa hiệu suất làm việc cho phòng Nhân sự.

## 🌟 Tính năng nổi bật

- **🤖 Trợ lý Gemini AI**: Tự động phân tích CV, trích xuất thông tin và chấm điểm Matching Score (0-100%) dựa trên JD.
- **📋 Kanban Pipeline**: Quy trình tuyển dụng trực quan với giao diện kéo thả mượt mà.
- **📊 HR Analytics**: Hệ thống báo cáo Phễu tuyển dụng (Funnel) và thống kê nguồn ứng viên theo thời gian thực.
- **📝 Online Assessment**: Hệ thống bài kiểm tra năng lực đầu vào và phiếu đánh giá (Scorecard) chuyên nghiệp.
- **📱 Career Site**: Cổng nghề nghiệp hiện đại, hỗ trợ ứng tuyển nhanh (Guest Apply) và tra cứu trạng thái hồ sơ.
- **🔒 Bảo mật & Phân quyền**: Chế độ Privacy Mode che lương và thông tin nhạy cảm theo vai trò người dùng.

## 🛠️ Công nghệ sử dụng

- **Frontend**: [Next.js 15](https://nextjs.org/) (App Router), [Tailwind CSS](https://tailwindcss.com/), [Shadcn UI](https://ui.shadcn.com/), [Lucide Icons](https://lucide.dev/).
- **Backend**: [NestJS](https://nestjs.com/), [Prisma ORM](https://www.prisma.io/).
- **AI Engine**: [Google Gemini Pro API](https://ai.google.dev/).
- **Database**: [PostgreSQL](https://www.postgresql.org/) (Supabase).
- **Infrastructure**: [Turborepo](https://turbo.build/), [Docker](https://www.docker.com/), [Cloudinary](https://cloudinary.com/) (File Storage).

## 📁 Cấu trúc Monorepo

```bash
├── apps
│   ├── frontend   # Giao diện Next.js
│   └── backend    # API NestJS (Dockerized)
├── packages
│   ├── db         # Schema Prisma & Database Client
│   ├── ui         # Shared UI Components (nếu có)
│   └── shared-types # Typescript interfaces dùng chung
└── turbo.json     # Cấu hình Monorepo Pipeline
```

## 🚀 Hướng dẫn cài đặt & Chạy Local

### 1. Cấu hình Environment Variables
Tạo file `.env` tại các thư mục `apps/backend/` và `apps/frontend/` dựa trên file `.env.example`.

### 2. Cài đặt Dependencies
```bash
npm install
```

### 3. Chạy dự án
```bash
npx turbo run dev
```

## 🌐 Triển khai & Nạp dữ liệu (Render/Docker)

Dự án hiện đang hoạt động trên môi trường **Render**.

### Nạp dữ liệu mẫu (Seeding)
Sau khi deploy backend thành công, truy cập đường dẫn sau để tự động nạp dữ liệu demo chuyên nghiệp:
👉 `[BACKEND_URL]/seed-data`

## 📧 Liên hệ
Dự án được phát triển cho cuộc thi Hackathon. Mọi thắc mắc xin vui lòng liên hệ đội ngũ phát triển.

Dev: Ngọc Tân https://lnt1923050301.id.vn
