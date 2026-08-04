// packages/db/src/index.ts
// Export Prisma Client và các Enum để Backend dùng đồng bộ
export { 
  PrismaClient, 
  JobStatus, 
  UserRole, 
  ApplicationStatus, 
  OfferStatus,
  InterviewFormat,
  InterviewStatus,
  TestStatus,
  CandidateSource,
  PostStatus,
  LeaveType,
  LeaveStatus,
  BulkJobStatus
} from '@prisma/client';
export * from '@prisma/client';
