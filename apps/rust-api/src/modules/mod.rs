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

//! 21 module — mỗi file `pub fn router() -> Router<AppState>`.
//! R1: auth/health/monitoring implement thật; còn lại stub cho R2 điền.
pub mod ai;
pub mod applications;
pub mod audit;
pub mod auth;
pub mod candidates;
pub mod comments;
pub mod employees;
pub mod evaluations;
pub mod health;
pub mod interviews;
pub mod jobs;
pub mod leaves;
pub mod monitoring;
pub mod notifications;
pub mod offers;
pub mod payslips;
pub mod posts;
pub mod reports;
pub mod storage;
pub mod tests;
pub mod users;
