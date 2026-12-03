use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// bulk_cv_jobs — Hàng chờ xử lý CV hàng loạt (Prisma `BulkCvJob`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct BulkCvJob {
    pub id: String,
    pub user_id: Option<String>,
    pub cv_text: String,
    pub job_description: String,
    pub status: String,
    pub result: sqlx::types::Json<serde_json::Value>,
    pub error_message: Option<String>,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}
