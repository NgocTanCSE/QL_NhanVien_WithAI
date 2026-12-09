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
