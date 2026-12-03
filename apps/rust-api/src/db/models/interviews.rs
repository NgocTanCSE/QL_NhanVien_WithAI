use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// interviews — Lịch phỏng vấn (Prisma `Interview`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Interview {
    pub id: String,
    pub application_id: String,
    pub title: String,
    pub scheduled_at: NaiveDateTime,
    pub format: String,
    pub meeting_link: Option<String>,
    pub status: String,
    pub notes: Option<String>,
    pub created_at: NaiveDateTime,
}

/// interviewer_assignments — Nhiệm vụ phỏng vấn (Prisma `InterviewerAssignment`,
/// khóa gồm interview_id + user_id).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct InterviewerAssignment {
    pub interview_id: String,
    pub user_id: String,
    pub is_primary_interviewer: bool,
}
