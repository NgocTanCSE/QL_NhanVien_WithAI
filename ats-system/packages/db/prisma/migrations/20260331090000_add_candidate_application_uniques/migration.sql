-- Keep DB constraints aligned with schema.prisma for upsert operations.
CREATE UNIQUE INDEX IF NOT EXISTS "candidates_email_key" ON "candidates"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "applications_candidate_id_job_id_key" ON "applications"("candidate_id", "job_id");
