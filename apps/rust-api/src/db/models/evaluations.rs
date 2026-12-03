use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// evaluations — Đánh giá sau phỏng vấn (Prisma `Evaluation`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Evaluation {
    pub id: String,
    pub application_id: String,
    pub interviewer_id: String,
    pub skills_score: i32,
    pub attitude_score: i32,
    pub english_score: i32,
    pub overall_score: f64,
    pub note: Option<String>,
    pub is_passed: bool,
    pub created_at: NaiveDateTime,
}
