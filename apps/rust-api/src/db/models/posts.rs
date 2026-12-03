use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// posts — Bài đăng / thông báo nội bộ (Prisma `Post`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Post {
    pub id: String,
    pub title: String,
    pub content: String,
    pub excerpt: Option<String>,
    pub category: String,
    pub status: String,
    pub author_id: String,
    pub published_at: Option<NaiveDateTime>,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}
