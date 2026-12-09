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
