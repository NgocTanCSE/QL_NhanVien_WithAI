// =============================================
// ENUMS - Dùng chung giữa Frontend & Backend
// =============================================

export enum UserRole {
  ADMIN = 'ADMIN',
  HR = 'HR',
  INTERVIEWER = 'INTERVIEWER',
  EMPLOYEE = 'EMPLOYEE',
  CANDIDATE = 'CANDIDATE',
}

export enum JobStatus {
  DRAFT = 'DRAFT',
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
}

export enum ApplicationStatus {
  NEW = 'NEW',
  SCREENING = 'SCREENING',
  REVIEWING = 'REVIEWING',
  INTERVIEW = 'INTERVIEW',
  OFFER = 'OFFER',
  HIRED = 'HIRED',
  REJECTED = 'REJECTED',
}

export enum InterviewFormat {
  ONLINE = 'ONLINE',
  OFFLINE = 'OFFLINE',
}

export enum InterviewStatus {
  SCHEDULED = 'SCHEDULED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum OfferStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
}

export enum TestStatus {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export enum CandidateSource {
  FACEBOOK = 'FACEBOOK',
  LINKEDIN = 'LINKEDIN',
  DIRECT = 'DIRECT',
  OTHER = 'OTHER',
}

// =============================================
// DTOs / Interfaces - Chia sẻ type an toàn
// =============================================

export interface UserDto {
  id: string;
  email: string;
  role: UserRole;
  createdAt: Date;
}

export interface JobPostingDto {
  id: string;
  title: string;
  description: string;
  salaryMin: number | null;
  salaryMax: number | null;
  department: string;
  status: JobStatus;
  deadline: Date | null;
  createdBy: string;
  createdAt: Date;
}

export interface CandidateDto {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  cvUrl: string | null;
  skills: string[];
  source: CandidateSource;
  isBlacklisted: boolean;
  blacklistReason: string | null;
  // expectedSalary chỉ trả về nếu role = ADMIN hoặc HR
  expectedSalary?: number | null;
}

export interface ApplicationDto {
  id: string;
  candidateId: string;
  jobId: string;
  status: ApplicationStatus;
  aiMatchingScore: number | null;
  aiAnalysis: Record<string, unknown> | null;
  isTalentPool: boolean;
  appliedAt: Date;
  candidate?: CandidateDto;
  job?: JobPostingDto;
}

export interface InterviewDto {
  id: string;
  applicationId: string;
  title: string;
  scheduledAt: Date;
  format: InterviewFormat;
  meetingLink: string | null;
  status: InterviewStatus;
  interviewers?: UserDto[];
}

export interface EvaluationDto {
  id: string;
  applicationId: string;
  interviewerId: string;
  skillsScore: number;
  attitudeScore: number;
  englishScore: number;
  overallScore: number;
  note: string | null;
  isPassed: boolean;
  interviewer?: UserDto;
}

export interface OfferDto {
  id: string;
  applicationId: string;
  salaryOffered: number;
  benefits: string | null;
  offerFileUrl: string | null;
  status: OfferStatus;
}

export interface AssessmentTestDto {
  id: string;
  applicationId: string;
  testUrl: string;
  score: number | null;
  status: TestStatus;
}

// =============================================
// API Response Wrappers
// =============================================

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

// =============================================
// Report / Dashboard Types
// =============================================

export interface RecruitmentFunnel {
  jobId: string;
  jobTitle: string;
  newCount: number;
  reviewingCount: number;
  interviewCount: number;
  offerCount: number;
  rejectedCount: number;
}

export interface SourceStats {
  source: CandidateSource;
  count: number;
}

export enum PostStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum LeaveType {
  ANNUAL = 'ANNUAL',
  SICK = 'SICK',
  UNPAID = 'UNPAID',
}

export enum LeaveStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum BulkJobStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  DONE = 'DONE',
  FAILED = 'FAILED',
}
