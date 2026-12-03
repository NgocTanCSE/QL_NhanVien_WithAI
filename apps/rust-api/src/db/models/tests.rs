use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// assessment_tests — Bài kiểm tra năng lực (Prisma `AssessmentTest`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct AssessmentTest {
    pub id: String,
    pub application_id: String,
    pub test_url: String,
    pub score: Option<f64>,
    pub status: String,
    pub completed_at: Option<NaiveDateTime>,
    pub created_at: NaiveDateTime,
}

/// quiz_questions — Câu hỏi bài test (Prisma `QuizQuestion`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct QuizQuestion {
    pub id: String,
    pub category: String,
    pub question: String,
    pub options: sqlx::types::Json<serde_json::Value>,
    pub correct_answer: i32,
    pub explanation: Option<String>,
    pub created_at: NaiveDateTime,
}
