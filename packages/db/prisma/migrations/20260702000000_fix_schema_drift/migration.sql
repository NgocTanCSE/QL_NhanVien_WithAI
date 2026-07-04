-- Fix: Add missing enum values to UserRole
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'EMPLOYEE';

-- Fix: Add missing enum values to ApplicationStatus
ALTER TYPE "ApplicationStatus" ADD VALUE IF NOT EXISTS 'SCREENING';
ALTER TYPE "ApplicationStatus" ADD VALUE IF NOT EXISTS 'HIRED';

-- Fix: Create missing enum types for migration 3
DO $$ BEGIN
  CREATE TYPE "PostStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "LeaveType" AS ENUM ('ANNUAL', 'SICK', 'UNPAID');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "LeaveStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "BulkJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'DONE', 'FAILED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Fix: Add missing columns to users table
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "google_id" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "avatar_url" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "full_name" TEXT;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "is_active" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "users" ALTER COLUMN "password_hash" DROP NOT NULL;

-- Fix: Add unique constraint on users.google_id
CREATE UNIQUE INDEX IF NOT EXISTS "users_google_id_key" ON "users"("google_id");

-- Fix: Add missing columns to candidates table
ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "cv_binary" BYTEA;
ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "google_id" TEXT;
ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "avatar_url" TEXT;
ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "is_email_verified" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "email_verification_token" TEXT;
ALTER TABLE "candidates" ADD COLUMN IF NOT EXISTS "email_verification_expires" TIMESTAMP(3);
ALTER TABLE "candidates" ALTER COLUMN "phone" DROP NOT NULL;

-- Fix: Add unique constraints on candidates
CREATE UNIQUE INDEX IF NOT EXISTS "candidates_google_id_key" ON "candidates"("google_id");
CREATE UNIQUE INDEX IF NOT EXISTS "candidates_email_verification_token_key" ON "candidates"("email_verification_token");

-- Fix: Add missing columns to job_postings table
ALTER TABLE "job_postings" ADD COLUMN IF NOT EXISTS "headcount" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "job_postings" ADD COLUMN IF NOT EXISTS "is_featured" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "job_postings" ADD COLUMN IF NOT EXISTS "public_link" TEXT;

-- Fix: Add missing columns to applications table
ALTER TABLE "applications" ADD COLUMN IF NOT EXISTS "notes" TEXT;
ALTER TABLE "applications" ADD COLUMN IF NOT EXISTS "last_action_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Fix: Add missing column to offers table
ALTER TABLE "offers" ADD COLUMN IF NOT EXISTS "offer_file_binary" BYTEA;

-- Fix: Add missing updated_at to payslips
ALTER TABLE "payslips" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Fix: Add missing updated_at to onboarding_tasks
ALTER TABLE "onboarding_tasks" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Fix: Add approved_by_id to leave_requests
ALTER TABLE "leave_requests" ADD COLUMN IF NOT EXISTS "approved_by_id" TEXT;
ALTER TABLE "leave_requests" ADD CONSTRAINT "leave_requests_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Fix: Create bulk_cv_jobs table
CREATE TABLE IF NOT EXISTS "bulk_cv_jobs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "cv_text" TEXT NOT NULL,
    "job_description" TEXT NOT NULL,
    "status" "BulkJobStatus" NOT NULL DEFAULT 'PENDING',
    "result" JSONB DEFAULT '{}',
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "bulk_cv_jobs_pkey" PRIMARY KEY ("id")
);

-- Fix: Add FK for bulk_cv_jobs
ALTER TABLE "bulk_cv_jobs" ADD CONSTRAINT "bulk_cv_jobs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
