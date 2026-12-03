use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// payslips — Phiếu lương (Prisma `Payslip`). `status` là String theo
/// cột DB (DRAFT, PAID, CANCELLED — không phải PG enum).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Payslip {
    pub id: String,
    pub user_id: String,
    pub month: i32,
    pub year: i32,
    pub base_salary: f64, // DECIMAL(15,2) → f64
    pub bonus: f64,       // DECIMAL(15,2) → f64
    pub deductions: f64,  // DECIMAL(15,2) → f64
    pub net_salary: f64,  // DECIMAL(15,2) → f64
    pub file_url: Option<String>,
    pub is_viewed: bool,
    pub status: String,
    pub processed_by: Option<String>,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}
