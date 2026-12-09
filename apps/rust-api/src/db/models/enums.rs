// Copyright 2026 NgocTanCSE (Lê Ngọc Tân)
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

//! 12 enum của Prisma schema — lưu thành `&'static str` constants (không dùng
//! Rust enum vì sqlx runtime query không cần và module route so sánh chuỗi
//! với contract `/docs/rust/api-contract.md`).
//!
//! Cột enum trong DB/PG Enum type; struct models dùng `String`, module
//! route map sang constants này (R2).

// enum UserRole
pub const USER_ROLE_ADMIN: &str = "ADMIN";
pub const USER_ROLE_HR: &str = "HR";
pub const USER_ROLE_INTERVIEWER: &str = "INTERVIEWER";
pub const USER_ROLE_EMPLOYEE: &str = "EMPLOYEE";

// enum JobStatus
pub const JOB_STATUS_DRAFT: &str = "DRAFT";
pub const JOB_STATUS_OPEN: &str = "OPEN";
pub const JOB_STATUS_CLOSED: &str = "CLOSED";

// enum ApplicationStatus
pub const APPLICATION_STATUS_NEW: &str = "NEW";
pub const APPLICATION_STATUS_SCREENING: &str = "SCREENING";
pub const APPLICATION_STATUS_REVIEWING: &str = "REVIEWING";
pub const APPLICATION_STATUS_INTERVIEW: &str = "INTERVIEW";
pub const APPLICATION_STATUS_OFFER: &str = "OFFER";
pub const APPLICATION_STATUS_HIRED: &str = "HIRED";
pub const APPLICATION_STATUS_REJECTED: &str = "REJECTED";

// enum InterviewFormat
pub const INTERVIEW_FORMAT_ONLINE: &str = "ONLINE";
pub const INTERVIEW_FORMAT_OFFLINE: &str = "OFFLINE";

// enum InterviewStatus
pub const INTERVIEW_STATUS_SCHEDULED: &str = "SCHEDULED";
pub const INTERVIEW_STATUS_COMPLETED: &str = "COMPLETED";
pub const INTERVIEW_STATUS_CANCELLED: &str = "CANCELLED";

// enum OfferStatus
pub const OFFER_STATUS_PENDING: &str = "PENDING";
pub const OFFER_STATUS_ACCEPTED: &str = "ACCEPTED";
pub const OFFER_STATUS_REJECTED: &str = "REJECTED";

// enum TestStatus
pub const TEST_STATUS_NOT_STARTED: &str = "NOT_STARTED";
pub const TEST_STATUS_IN_PROGRESS: &str = "IN_PROGRESS";
pub const TEST_STATUS_COMPLETED: &str = "COMPLETED";

// enum CandidateSource
pub const CANDIDATE_SOURCE_FACEBOOK: &str = "FACEBOOK";
pub const CANDIDATE_SOURCE_LINKEDIN: &str = "LINKEDIN";
pub const CANDIDATE_SOURCE_DIRECT: &str = "DIRECT";
pub const CANDIDATE_SOURCE_OTHER: &str = "OTHER";

// enum PostStatus
pub const POST_STATUS_DRAFT: &str = "DRAFT";
pub const POST_STATUS_PUBLISHED: &str = "PUBLISHED";
pub const POST_STATUS_ARCHIVED: &str = "ARCHIVED";

// enum LeaveType
pub const LEAVE_TYPE_ANNUAL: &str = "ANNUAL";
pub const LEAVE_TYPE_SICK: &str = "SICK";
pub const LEAVE_TYPE_UNPAID: &str = "UNPAID";

// enum LeaveStatus
pub const LEAVE_STATUS_PENDING: &str = "PENDING";
pub const LEAVE_STATUS_APPROVED: &str = "APPROVED";
pub const LEAVE_STATUS_REJECTED: &str = "REJECTED";

// enum BulkJobStatus
pub const BULK_JOB_STATUS_PENDING: &str = "PENDING";
pub const BULK_JOB_STATUS_PROCESSING: &str = "PROCESSING";
pub const BULK_JOB_STATUS_DONE: &str = "DONE";
pub const BULK_JOB_STATUS_FAILED: &str = "FAILED";
