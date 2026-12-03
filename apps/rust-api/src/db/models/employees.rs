use chrono::NaiveDateTime;
use serde::Serialize;
use sqlx::FromRow;

/// employee_profiles — Hồ sơ nhân viên (Prisma `EmployeeProfile`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct EmployeeProfile {
    pub id: String,
    pub user_id: String,
    pub employee_code: String,
    pub department: String,
    pub position: String,
    pub base_salary: Option<f64>, // DECIMAL(15,2) → f64
    pub join_date: NaiveDateTime,
    pub bank_account: Option<String>,
    pub tax_code: Option<String>,
    pub address: Option<String>,
    pub notes: Option<String>,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}

/// onboarding_tasks — Tiến độ onboarding (Prisma `OnboardingTask`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct OnboardingTask {
    pub id: String,
    pub user_id: String,
    pub title: String,
    pub description: Option<String>,
    pub is_completed: bool,
    pub created_at: NaiveDateTime,
}
