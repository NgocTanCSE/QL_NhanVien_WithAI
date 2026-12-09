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

/// applications — Đơn ứng tuyển / Pipeline (Prisma `Application`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Application {
    pub id: String,
    pub candidate_id: String,
    pub job_id: String,
    pub status: String,
    pub ai_matching_score: Option<f64>, // Float? 0-100 từ Gemini — seed để NULL
    pub ai_analysis: Option<sqlx::types::Json<serde_json::Value>>,
    pub evaluation_score: Option<f64>,
    pub is_talent_pool: bool,
    pub notes: Option<String>,
    pub deleted_at: Option<NaiveDateTime>,
    pub applied_at: NaiveDateTime,
    pub last_action_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}

/// comments — Bình luận trên hồ sơ (Prisma `Comment`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Comment {
    pub id: String,
    pub application_id: String,
    pub user_id: String,
    pub content: String,
    pub created_at: NaiveDateTime,
}
