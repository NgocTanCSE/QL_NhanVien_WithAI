// Copyright 2026 NgocTanCSE (Lê Ngọc Tân)
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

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
