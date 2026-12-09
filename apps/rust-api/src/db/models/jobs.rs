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
