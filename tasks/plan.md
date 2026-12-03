# Kế hoạch chỉnh lại dự án ATS Recruitment Premium

> Trạng thái: **Đang thực hiện** (Build mode)
> Triết lý: dự án chạy trên **HuggingFace Spaces bằng Docker** (Spacefile / docker-compose), không chạy cục bản. Các artifact cục bản (`.next`, `dist`, `.turbo`) và `node_modules` đã được `.gitignore` và sẽ **xóa** để tinh gọn; Docker/HF build lại. **Không xóa bất kỳ source nào.**

## 1. Kiến trúc hiện tại (đã đọc)

Monorepo Turborepo:
- `apps/frontend` — Next.js 15 (App Router), shadcn/ui + Tailwind. Giao diện nhân sự (Dashboard, Pipeline, Jobs...) + Career Site (public).
- `apps/api` — BFF (Next.js API proxy), proxy `/auth/login` + catch-all `[[...path]]` → backend NestJS, HttpOnly cookie.
- `apps/backend` — NestJS API, Prisma, Passport (JWT + Google OAuth20), Gemini + HuggingFace AI fallback, BullMQ.
- `apps/ai-service` — FastAPI (Python), `/parse-cv`, `/score-match`, `/summarize-cv`.
- `packages/db` — Prisma schema + migrations + seed.
- `packages/ui`, `packages/shared-types`, `packages/eslint-config`, `packages/typescript-config`.
- Deploy HF: `.github/workflows/sync_to_hf.yml` (push backend + frontend Spaces). `Spacefile` ở mỗi service.

## 2. Nhận định trạng thái

- **Google OAuth REAL** (`passport-google-oauth20`), backend tạo/cập nhật Candidate trong DB, gửi email xác thực, ký JWT thật.
- **Dữ liệu REAL** — các page frontend (`dashboard`, `pipeline`, `reports`, `jobs`, `portal`, `interviews`) gọi API thật qua BFF.
- **Lỗi navigation:** `verify-pending` dùng `<Link href="/auth/login">` → gãy (login ở `/login`).
- **AI-aesthetic còn lại:** logo "A" hộp giấy dở ở mọi nơi; gradient blur blob ở hero + login; trang verify-pending dùng dark slate + neon glow (lệch palette); text gradient toù tiết ở hero; brand "Visionary" lan man.

## 3. Quyết định cấu trúc / thiết kế

### 3.1 Frontend — tách 2 mục rõ rệt
- `src/components/app/` — thành phần ứng dụng tính năng (di chuyển `components/pipeline/` → `components/app/pipeline/`).
- `src/components/reports/` — thành phần giao diện báo cáo (tái sử dụng `reports/` page + component chung).
- Cập nhật imports tại `dashboard/pipeline/page.tsx` & `dashboard/pipeline/[id]/page.tsx`.

> Lưu ý: Next.js App Router bắt buộc route ở `src/app/` — không tách route ra ngoài. Chúng tôi tách **component** thành 2 mục rõ rệt, giữ routing nguyên vị.

### 3.2 Design tokens (non-AI)
- Bảng màu ngữ nghĩa, nhất quán SnowUI (đen `#1C1C1C` + xám sáng `#F7F9FB` + pastel accents). **Bỏ** gradient blur blob.
- Logo SVG chuyên nghiệp (đihoa).
- Bán kính nhất quán (`--radius: 12px`, card `rounded-[16px]`).
- Branding thống nhất: **"ATS Premium"** (bỏ "Visionary").

### 3.3 Dọn tài liệu & script
- `.md/.docx` kế hoạch → `docs/planning/`.
- Entrypoint scripts → `scripts/`, cập nhật tham chiếu Docker (docker-compose*, Dockerfile*).

### 3.4 Xóa local-only artifact
- Xóa `node_modules` (root, apps/*, packages/*), `.next`, `dist`, `.turbo`, `.next/cache`.

## 4. Thứ tự thực hiện (incremental)
1. Logo SVG component.
2. Design tokens `globals.css`.
3. Auth/public pages (login, verify-pending, callback, header, footer) — bỏ AI blob, dùng logo, đồng nhất palette.
4. Dashboard shell + reports page.
5. Tách frontend components (app/ + reports/).
6. Sửa navigation path gãy.
7. Dọn góc tài liệu + script (cập nhật Docker refs).
8. Build-verify frontend (trước khi xóa node_modules).
9. Xóa node_modules + local artifacts.
10. Tổng kết / ADR ghi nhận.

## 5. Rủi ro & giảm thiểu
- Di chuyển component phá import → cập nhật đầy đủ import paths (đã liệt kê).
- Di chuyển entrypoint phá Docker → cập nhật mọi tham chiếu.
- Thiết kế thay đổi CSS → build verify.
- Xóa node_modules → chỉ xóa local, git đã ignore; Docker rebuild.
