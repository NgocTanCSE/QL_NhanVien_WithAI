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

/// interviews — Lịch phỏng vấn (Prisma `Interview`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Interview {
    pub id: String,
    pub application_id: String,
    pub title: String,
    pub scheduled_at: NaiveDateTime,
    pub format: String,
    pub meeting_link: Option<String>,
    pub status: String,
    pub notes: Option<String>,
    pub created_at: NaiveDateTime,
}

/// interviewer_assignments — Nhiệm vụ phỏng vấn (Prisma `InterviewerAssignment`,
/// khóa gồm interview_id + user_id).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct InterviewerAssignment {
    pub interview_id: String,
    pub user_id: String,
    pub is_primary_interviewer: bool,
}
