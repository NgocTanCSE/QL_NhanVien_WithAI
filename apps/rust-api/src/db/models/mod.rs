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

//! 20 struct `FromRow` — 1 file mỗi domain, re-export ở đây.
//!
//! - Field snake_case khớp tên cột DB (theo `@map` trong schema.prisma).
//! - `id` luôn `String` (UUID v4 trong DB).
//! - Timestamp: `chrono::NaiveDateTime` (NULL → `Option<NaiveDateTime>`).
//!   Deviations ghi chú ở cuối file.
//! - Enum: `String`, map với `models::enums::*` (12 enum).
//! - JSONB: `sqlx::types::Json<serde_json::Value>` (`serde(transparent)` nên
//!   JSON response là giá trị thuần, không bị wrap).
//! - DECIMAL(15,2): `f64` — contract §10: module SELECT `::float8` (và
//!   f64 vẫn decode được numeric ở text format). R2 chuẩn hoá nếu cần.
//! - BYTEA nặng (`cv_binary`, `offer_file_binary`): `#[serde(skip)]` theo
//!   contract §10 (RAW route mới trả bytes).

pub mod applications;
pub mod audit;
pub mod candidates;
pub mod employees;
pub mod enums;
pub mod evaluations;
pub mod interviews;
pub mod jobs;
pub mod leaves;
pub mod notifications;
pub mod offers;
pub mod payslips;
pub mod posts;
pub mod storage;
pub mod tests;
pub mod users;

pub use applications::{Application, Comment};
pub use audit::AuditLog;
pub use candidates::Candidate;
pub use employees::{EmployeeProfile, OnboardingTask};
pub use evaluations::Evaluation;
pub use interviews::{Interview, InterviewerAssignment};
pub use jobs::JobPosting;
pub use leaves::LeaveRequest;
pub use notifications::{Notification, NotificationPreference};
pub use offers::Offer;
pub use payslips::Payslip;
pub use posts::Post;
pub use storage::BulkCvJob;
pub use tests::{AssessmentTest, QuizQuestion};
pub use users::User;

use chrono::NaiveDateTime;

/// Format timestamp kiểu JS `Date.toISOString()`: `2026-12-03T10:00:00.000Z`.
/// Dùng `#[serde(serialize_with = "crate::db::models::iso")]` khi cần chuẩn
/// ISO-Z — hiện field timestamp để serialize mặc định của chrono
/// (deviation, R2 sẽ chuẩn hoá tập trung).
pub fn iso(dt: NaiveDateTime) -> String {
    dt.format("%Y-%m-%dT%H:%M:%S%.3fZ").to_string()
}
