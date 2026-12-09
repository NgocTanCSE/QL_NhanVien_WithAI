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

/// evaluations — Đánh giá sau phỏng vấn (Prisma `Evaluation`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Evaluation {
    pub id: String,
    pub application_id: String,
    pub interviewer_id: String,
    pub skills_score: i32,
    pub attitude_score: i32,
    pub english_score: i32,
    pub overall_score: f64,
    pub note: Option<String>,
    pub is_passed: bool,
    pub created_at: NaiveDateTime,
}
