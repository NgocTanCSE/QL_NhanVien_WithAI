use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// audit_logs — Nhật ký hoạt động (Prisma `AuditLog`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct AuditLog {
    pub id: String,
    pub user_id: Option<String>,
    pub action: String,
    pub entity: String,
    pub entity_id: String,
    pub details: Option<sqlx::types::Json<serde_json::Value>>,
    pub created_at: NaiveDateTime,
}
