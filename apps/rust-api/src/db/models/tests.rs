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

/// assessment_tests — Bài kiểm tra năng lực (Prisma `AssessmentTest`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct AssessmentTest {
    pub id: String,
    pub application_id: String,
    pub test_url: String,
    pub score: Option<f64>,
    pub status: String,
    pub completed_at: Option<NaiveDateTime>,
    pub created_at: NaiveDateTime,
}

/// quiz_questions — Câu hỏi bài test (Prisma `QuizQuestion`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct QuizQuestion {
    pub id: String,
    pub category: String,
    pub question: String,
    pub options: sqlx::types::Json<serde_json::Value>,
    pub correct_answer: i32,
    pub explanation: Option<String>,
    pub created_at: NaiveDateTime,
}
