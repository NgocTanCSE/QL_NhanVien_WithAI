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

//! HR/Admin pages — mỗi page 1 file; hr.rs (dashboard) đã port thật.
pub mod helpers;
pub mod hr;

pub mod admin;
pub mod admin_logs;
pub mod admin_posts;
pub mod employee_leaves;
pub mod employee_onboarding;
pub mod employee_payslips;
pub mod employee_profile;
pub mod employees;
pub mod leaves;
pub mod onboarding;
pub mod payslips;
pub mod payslips_admin;
pub mod reports;
pub mod users;

pub use admin::*;
pub use admin_logs::*;
pub use admin_posts::*;
pub use employee_leaves::*;
pub use employee_onboarding::*;
pub use employee_payslips::*;
pub use employee_profile::*;
pub use employees::*;
pub use hr::*;
pub use leaves::*;
pub use onboarding::*;
pub use payslips::*;
pub use payslips_admin::*;
pub use reports::*;
pub use users::*;
