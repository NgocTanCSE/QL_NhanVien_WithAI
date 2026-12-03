use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// users — Quản trị viên, HR, Interviewer, Employee (Prisma `User`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct User {
    pub id: String,
    pub email: String,
    pub password_hash: Option<String>,
    pub google_id: Option<String>,
    pub avatar_url: Option<String>,
    pub role: String,
    pub full_name: Option<String>,
    pub is_active: bool,
    pub reset_password_token: Option<String>,
    pub reset_password_expires: Option<NaiveDateTime>,
    pub deleted_at: Option<NaiveDateTime>,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}
