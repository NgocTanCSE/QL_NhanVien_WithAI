use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// job_postings — Tin tuyển dụng (Prisma `JobPosting`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct JobPosting {
    pub id: String,
    pub title: String,
    pub description: String,
    pub salary_min: Option<f64>, // DECIMAL(15,2) → f64
    pub salary_max: Option<f64>, // DECIMAL(15,2) → f64
    pub department: String,
    pub headcount: i32,
    pub status: String,
    pub is_featured: bool,
    pub public_link: Option<String>,
    pub deadline: Option<NaiveDateTime>,
    pub created_by_id: String,
    pub deleted_at: Option<NaiveDateTime>,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
    pub hired_count: i32,
}
