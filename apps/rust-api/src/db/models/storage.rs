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

/// bulk_cv_jobs — Hàng chờ xử lý CV hàng loạt (Prisma `BulkCvJob`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct BulkCvJob {
    pub id: String,
    pub user_id: Option<String>,
    pub cv_text: String,
    pub job_description: String,
    pub status: String,
    pub result: sqlx::types::Json<serde_json::Value>,
    pub error_message: Option<String>,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}
