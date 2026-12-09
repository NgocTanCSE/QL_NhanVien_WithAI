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

/// offers — Thư mời nhận việc (Prisma `Offer`).
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Offer {
    pub id: String,
    pub application_id: String,
    pub salary_offered: f64, // DECIMAL(15,2) → f64
    pub benefits: Option<String>,
    pub offer_file_url: Option<String>,
    #[serde(skip)]
    pub offer_file_binary: Option<Vec<u8>>, // BYTEA nặng — contract §10
    pub status: String,
    pub created_at: NaiveDateTime,
    pub updated_at: NaiveDateTime,
}
