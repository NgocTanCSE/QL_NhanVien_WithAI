export declare enum UserRole {
    ADMIN = "ADMIN",
    HR = "HR",
    INTERVIEWER = "INTERVIEWER"
}
export declare enum JobStatus {
    DRAFT = "DRAFT",
    OPEN = "OPEN",
    CLOSED = "CLOSED"
}
export declare enum ApplicationStatus {
    NEW = "NEW",
    REVIEWING = "REVIEWING",
    INTERVIEW = "INTERVIEW",
    OFFER = "OFFER",
    REJECTED = "REJECTED"
}
export declare enum InterviewFormat {
    ONLINE = "ONLINE",
    OFFLINE = "OFFLINE"
}
export declare enum InterviewStatus {
    SCHEDULED = "SCHEDULED",
    COMPLETED = "COMPLETED",
    CANCELLED = "CANCELLED"
}
export declare enum OfferStatus {
    PENDING = "PENDING",
    ACCEPTED = "ACCEPTED",
    REJECTED = "REJECTED"
}
export declare enum TestStatus {
    NOT_STARTED = "NOT_STARTED",
    IN_PROGRESS = "IN_PROGRESS",
    COMPLETED = "COMPLETED"
}
export declare enum CandidateSource {
    FACEBOOK = "FACEBOOK",
    LINKEDIN = "LINKEDIN",
    DIRECT = "DIRECT",
    OTHER = "OTHER"
}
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
