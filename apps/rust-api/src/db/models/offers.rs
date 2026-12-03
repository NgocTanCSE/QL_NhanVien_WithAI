use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// offers — Thư mời nhận việc (Prisma `Offer`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Offer {
    pub id: String,
    pub application_id: String,
    pub salary_offered: f64, // DECIMAL(15,2) → f64
    pub benefits: Option<String>,
    pub offer_file_url: Option<String>,
    #[serde(skip)]
    pub offer_file_binary: Option<Vec<u8>>, // BYTEA nặng — contract §10
    pub status: String,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}
