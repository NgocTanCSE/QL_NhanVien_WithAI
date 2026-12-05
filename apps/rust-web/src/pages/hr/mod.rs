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
