-- ==========================================
-- 1. CẬP NHẬT TRƯỜNG XÁC THỰC EMAIL (CANDIDATES)
-- ==========================================

-- Thêm trường trạng thái xác thực
ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "is_email_verified" BOOLEAN DEFAULT FALSE;

-- Thêm trường token xác thực (phải là duy nhất)
ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "email_verification_token" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "candidates_email_verification_token_key" ON "candidates"("email_verification_token");

-- Thêm trường thời gian hết hạn của token
ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "email_verification_expires" TIMESTAMP WITH TIME ZONE;


-- ==========================================
-- 2. CẬP NHẬT TRƯỜNG CHỈ TIÊU TUYỂN DỤNG (JOB_POSTINGS)
-- ==========================================

-- Thêm trường headcount cho tin tuyển dụng
ALTER TABLE "job_postings" ADD COLUMN IF NOT EXISTS "headcount" INTEGER DEFAULT 1;

-- Cập nhật ghi chú (Optional: giúp Supabase Dashboard dễ hiểu hơn)
COMMENT ON COLUMN "candidates"."is_email_verified" IS 'Trạng thái xác thực email của ứng viên';
COMMENT ON COLUMN "job_postings"."headcount" IS 'Số lượng nhân sự tối đa cần tuyển cho vị trí này';
