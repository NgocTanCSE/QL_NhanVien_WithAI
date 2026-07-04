-- AlterTable: Add soft delete fields
ALTER TABLE "users" ADD COLUMN "deleted_at" TIMESTAMP(3);
ALTER TABLE "candidates" ADD COLUMN "deleted_at" TIMESTAMP(3);
ALTER TABLE "job_postings" ADD COLUMN "deleted_at" TIMESTAMP(3);
ALTER TABLE "applications" ADD COLUMN "deleted_at" TIMESTAMP(3);

-- CreateIndex: Add composite index for BulkCvJob queries
CREATE INDEX "bulk_cv_jobs_status_user_id_idx" ON "bulk_cv_jobs"("status", "user_id");

-- CreateIndex: Add index for soft delete queries
CREATE INDEX "users_deleted_at_idx" ON "users"("deleted_at");
CREATE INDEX "candidates_deleted_at_idx" ON "candidates"("deleted_at");
CREATE INDEX "job_postings_deleted_at_idx" ON "job_postings"("deleted_at");
CREATE INDEX "applications_deleted_at_idx" ON "applications"("deleted_at");
