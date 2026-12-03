# KẾ HOẠCH FIX 2 PHẦN CUỐI: QUIZ SYSTEM + ERROR BOUNDARY

## PHASE A: QUIZ SYSTEM (Portal Test Page)

### A.1 Backend - Thêm endpoint lấy câu hỏi quiz
- [A.1.1] Tạo file `apps/backend/src/modules/tests/dto/create-quiz.dto.ts` - DTO cho quiz request
- [A.1.2] Tạo file `apps/backend/src/modules/tests/quiz-questions.ts` - Danh sách câu hỏi theo category
- [A.1.3] Thêm method `getQuizQuestions(category)` vào `tests.service.ts`
- [A.1.4] Thêm route `GET /tests/quiz/:category` vào `tests.controller.ts`

### A.2 Frontend - Kết nối quiz với API thật
- [A.2.1] Fix `portal/test/page.tsx`: gọi API `GET /tests/quiz/:category` thay vì hardcoded
- [A.2.2] Fix: khi nộp bài, gọi API `PUT /tests/:id/submit` để lưu điểm
- [A.2.3] Fix: dùng Progress component từ `@/components/ui/progress` thay vì tự tạo
- [A.2.4] Fix: xóa component `ClipboardListIcon` tái định nghĩa, dùng lucide-react

## PHASE B: ERROR BOUNDARY

### B.1 Frontend - Tạo ErrorBoundary component
- [B.1.1] Tạo file `apps/frontend/src/components/error-boundary.tsx`
- [B.1.2] Wrap Root Layout với ErrorBoundary
- [B.1.3] Wrap Dashboard Layout với ErrorBoundary

## TIẾN ĐỘ
- **Phase A**: ✅ HOÀN THÀNH (quiz-questions.ts, tests.service.ts, tests.controller.ts, portal/test/page.tsx)
- **Phase B**: ✅ HOÀN THÀNH (error-boundary.tsx, root layout, dashboard layout)
