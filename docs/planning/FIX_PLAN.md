# Kế hoạch Fix lỗi - ATS System

## 🔴 Ưu tiên CRITICAL (Phải fix trước khi deploy lên HF)

### 1. Sửa Dockerfile production (backend) - `Dockerfile`
- **Vấn đề**: CMD dùng sai đường dẫn `dist/src/main.js` thay vì `dist/main.js`
- **Fix**: Thay đổi thành `node dist/main.js`
- **Thời gian**: 5 phút

### 2. Tạo Dockerfile production cho API (BFF) - `apps/api/Dockerfile`
- **Vấn đề**: Chỉ có `Dockerfile.dev`, thiếu production Dockerfile
- **Fix**: Tạo mới production Dockerfile tương tự frontend/Dockerfile

### 3. Sửa Google OAuth port trong login page - `apps/frontend/src/app/login/page.tsx:119`
- **Vấn đề**: Dùng `4000` thay vì `3001` cho BFF
- **Fix**: Thay `http://localhost:4000` → `http://localhost:3001`

### 4. Sửa verify-email endpoint - `apps/frontend/src/app/verify-email/page.tsx:27`
- **Vấn đề**: Gọi sai endpoint `/candidates/verify-email`
- **Fix**: Thay thành `/auth/verify-email?token=${token}`

---

## 🟠 Ưu tiên HIGH (Cần fix ngay sau CRITICAL)

### 5. Sửa applyPublic validation - `apps/backend/src/modules/applications/applications.service.ts:165`
- **Vấn đề**: Yêu cầu email verified nhưng Google OAuth tạo chưa xác thực
- **Fix**: Xóa hoặc relax điều kiện `isEmailVerified` để cho phép apply

### 6. Thêm PrismaModule vào AI Queue module - `apps/backend/src/modules/ai/ai-queue.module.ts`
- **Fix**: Thêm import `PrismaModule` vào imports

### 7. Sửa backend Dockerfile thiếu npm install
- **Fix**: Thêm bước `npm install` trước prisma generate

---

## 🟡 Ưu tiên MEDIUM (Fix trong sprint tới)

### 8. Sửa constructor hoá method order - `candidates.service.ts`
- **Fix**: Di chuyển method `createCandidate` xuống dưới constructor

### 9. Sửa orderBy pagination format - `applications.service.ts:75`
- **Fix**: Chỉnh lại format đúng

### 10. Sửa rate-limit middleware error handling
- **Fix**: Thêm proper error handling khi Redis fail

---

## 🟢 Ưu tiên LOW (Có thể fix sau)

### 11. Đồng bộ .env.example giữa root và backend
### 12. Sửa Google strategy default port
### 13. Sửa CSRF middleware validation
### 14. Kiểm tra type mismatch UserRole ở frontend

---

## Thứ tự thực hiện đề xuất:

1. **Ngày 1**: Fix CRITICAL (#1-4) - Đảm bảo chạy được trên HF
2. **Ngày 2**: Fix HIGH (#5-7) - Hoàn thiện flow apply & AI queue
3. **Ngày 3**: Fix MEDIUM (#8-10) - Tối ưu performance
4. **Ngày 4**: Fix LOW (#11-14) - Dọn dẹp code

Tổng estimate: ~4 ngày làm việc (1-2 developer)