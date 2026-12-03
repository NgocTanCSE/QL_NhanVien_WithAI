use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// leave_requests — Đơn xin nghỉ phép (Prisma `LeaveRequest`).
/// Cột DB tên `type` → field dùng raw identifier `r#type` (vẫn khớp tên cột
/// và serde vẫn trả `"type"`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct LeaveRequest {
    pub id: String,
    pub user_id: String,
    pub start_date: NaiveDateTime,
    pub end_date: NaiveDateTime,
    pub reason: String,
    pub r#type: String,
    pub status: String,
    pub approved_by_id: Option<String>,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}
