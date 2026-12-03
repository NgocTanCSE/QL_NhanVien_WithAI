-- Sync migrations ↔ schema: bổ sung cột/index/table còn thiếu (quiz_questions,
-- notification_preferences, users.reset_password_*, applications.evaluation_score,
-- job_postings.hired_count, bulk_cv_jobs camelCase...) — migrate deploy trước đó
-- fail P2022/P3018 dù seed/API vẫn gọi các field này.
-- DropIndex
DROP INDEX "applications_deleted_at_idx";

-- DropIndex
DROP INDEX "bulk_cv_jobs_status_user_id_idx";

-- DropIndex
DROP INDEX "candidates_deleted_at_idx";

-- DropIndex
DROP INDEX "job_postings_deleted_at_idx";

-- DropIndex
DROP INDEX "users_deleted_at_idx";

-- AlterTable
ALTER TABLE "applications" ADD COLUMN     "evaluation_score" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "bulk_cv_jobs" DROP COLUMN "cv_text",
DROP COLUMN "error_message",
DROP COLUMN "job_description",
ADD COLUMN     "cvText" TEXT NOT NULL,
ADD COLUMN     "errorMessage" TEXT,
ADD COLUMN     "jobDescription" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "job_postings" ADD COLUMN     "hired_count" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "onboarding_tasks" DROP COLUMN "updated_at";

-- AlterTable
ALTER TABLE "payslips" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "reset_password_expires" TIMESTAMP(3),
ADD COLUMN     "reset_password_token" TEXT;

-- CreateTable
CREATE TABLE "notification_preferences" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "email_enabled" BOOLEAN NOT NULL DEFAULT true,
    "push_enabled" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quiz_questions" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "correctAnswer" INTEGER NOT NULL,
    "explanation" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quiz_questions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "notification_preferences_user_id_key" ON "notification_preferences"("user_id");

-- CreateIndex
CREATE INDEX "quiz_questions_category_idx" ON "quiz_questions"("category");

-- CreateIndex
CREATE INDEX "applications_status_job_id_idx" ON "applications"("status", "job_id");

-- CreateIndex
CREATE INDEX "applications_candidate_id_idx" ON "applications"("candidate_id");

-- CreateIndex
CREATE INDEX "assessment_tests_application_id_idx" ON "assessment_tests"("application_id");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_created_at_idx" ON "audit_logs"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "bulk_cv_jobs_status_idx" ON "bulk_cv_jobs"("status");

-- CreateIndex
CREATE INDEX "bulk_cv_jobs_user_id_idx" ON "bulk_cv_jobs"("user_id");

-- CreateIndex
CREATE INDEX "evaluations_application_id_idx" ON "evaluations"("application_id");

-- CreateIndex
CREATE INDEX "interviews_application_id_idx" ON "interviews"("application_id");

-- CreateIndex
CREATE INDEX "interviews_scheduled_at_idx" ON "interviews"("scheduled_at");

-- CreateIndex
CREATE INDEX "job_postings_status_is_featured_idx" ON "job_postings"("status", "is_featured");

-- CreateIndex
CREATE INDEX "leave_requests_user_id_status_idx" ON "leave_requests"("user_id", "status");

-- CreateIndex
CREATE INDEX "notifications_user_id_is_read_idx" ON "notifications"("user_id", "is_read");

-- CreateIndex
CREATE INDEX "onboarding_tasks_user_id_idx" ON "onboarding_tasks"("user_id");

-- CreateIndex
CREATE INDEX "payslips_user_id_month_year_idx" ON "payslips"("user_id", "month", "year");

-- CreateIndex
CREATE INDEX "posts_status_published_at_idx" ON "posts"("status", "published_at");

-- CreateIndex
CREATE UNIQUE INDEX "users_reset_password_token_key" ON "users"("reset_password_token");

-- AddForeignKey
ALTER TABLE "payslips" ADD CONSTRAINT "payslips_processed_by_fkey" FOREIGN KEY ("processed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

