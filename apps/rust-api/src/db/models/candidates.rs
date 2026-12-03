use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// candidates — Ứng viên (Prisma `Candidate`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Candidate {
    pub id: String,
    pub full_name: String,
    pub phone: Option<String>,
    pub email: String,
    pub cv_url: Option<String>,
    #[serde(skip)]
    pub cv_binary: Option<Vec<u8>>, // BYTEA nặng — contract §10: chỉ RAW route trả bytes
    pub google_id: Option<String>,
    pub avatar_url: Option<String>,
    pub skills: sqlx::types::Json<serde_json::Value>,
    pub expected_salary: Option<f64>, // DECIMAL(15,2) → f64 (module SELECT ::float8)
    pub source: String,
    pub is_blacklisted: bool,
    pub blacklist_reason: Option<String>,
    pub deleted_at: Option<NaiveDateTime>,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
    pub is_email_verified: bool,
    pub email_verification_token: Option<String>,
    pub email_verification_expires: Option<NaiveDateTime>,
}
