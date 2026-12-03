use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// notifications — Thông báo hệ thống (Prisma `Notification`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Notification {
    pub id: String,
    pub user_id: String,
    pub title: String,
    pub message: String,
    pub is_read: bool,
    pub link: Option<String>,
    pub created_at: NaiveDateTime,
}

/// notification_preferences — Cài đặt thông báo (Prisma `NotificationPreference`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct NotificationPreference {
    pub id: String,
    pub user_id: String,
    pub email_enabled: bool,
    pub push_enabled: bool,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}
