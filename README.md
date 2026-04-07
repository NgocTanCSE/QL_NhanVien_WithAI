---
title: ATS Recruitment Backend
emoji: 🚀
colorFrom: blue
colorTo: green
sdk: docker
app_port: 7860
app_file: apps/backend/Dockerfile
---

# ATS System - AI Recruitment Platform

Dự án này được tối ưu hóa cho **Hugging Face Spaces** để đảm bảo hiệu năng cao nhất (16GB RAM) phục vụ cuộc thi Hackathon.

## 📁 Cấu trúc thư mục
- `apps/backend`: NestJS API (Docker)
- `apps/frontend`: Next.js Giao diện (Vercel)
- `packages/db`: Prisma Schema & Client
- `packages/shared-types`: Types chung cho toàn Monorepo

## 🚀 Triển khai (Backend)
Để triển khai lên Hugging Face Spaces:
1. Tạo một New Space -> Chọn **Docker**.
2. Kết nối với GitHub.
3. Thêm các Variables/Secrets (DATABASE_URL, GEMINI_API_KEY, v.v.).
4. Web sẽ lắng nghe tại cổng **7860**.
