//! Pages — 4 page thật (home / jobs / job_detail / login) + placeholder cho
//! 36 route còn lại (router.rs R1-A3). Placeholder sinh bằng macro
//! `placeholder_page!` (xem pages/placeholder.rs); macro tạo `pub fn` nên
//! router.rs `use crate::pages::*;` lấy đủ component.

pub mod home;
pub mod job_detail;
pub mod jobs;
pub mod login;
pub mod placeholder;

use dioxus::prelude::*;

pub use home::*;
pub use job_detail::*;
pub use jobs::*;
pub use login::*;

use crate::pages::placeholder::Placeholder;

// ---- Auth/public còn lại (placeholder) ----
crate::placeholder_page!(VerifyEmail, "Verify Email");
crate::placeholder_page!(ForgotPassword, "Forgot Password");
crate::placeholder_page!(ResetPassword, "Reset Password");
crate::placeholder_page!(AuthCallback, "Auth Callback");
crate::placeholder_page!(VerifyPending, "Verify Pending");
crate::placeholder_page!(Cookies, "Cookies");
crate::placeholder_page!(Privacy, "Chính sách Bảo mật");
crate::placeholder_page!(Terms, "Điều khoản Sử dụng");

// ---- Portal (placeholder) ----
crate::placeholder_page!(Portal, "Portal");
crate::placeholder_page!(PortalTest, "Portal Test");
crate::placeholder_page!(PortalStatus, "Portal Status");

// ---- Dashboard core (placeholder) ----
crate::placeholder_page!(Dashboard, "Dashboard");
crate::placeholder_page!(Pipeline, "Pipeline");
crate::placeholder_page!(PipelineDetail, "Pipeline Detail", id);
crate::placeholder_page!(ApplicationDetail, "Application Detail", id);
crate::placeholder_page!(DashboardJobs, "Dashboard Jobs");
crate::placeholder_page!(Interviews, "Interviews");
crate::placeholder_page!(Evaluations, "Evaluations");
crate::placeholder_page!(Interviewer, "Interviewer");
crate::placeholder_page!(MyApplications, "My Applications");
crate::placeholder_page!(Settings, "Settings");

// ---- HR/Admin (placeholder) ----
crate::placeholder_page!(Hr, "HR");
crate::placeholder_page!(HrEmployees, "HR Employees");
crate::placeholder_page!(HrLeaves, "HR Leaves");
crate::placeholder_page!(HrOnboarding, "HR Onboarding");
crate::placeholder_page!(HrPayslips, "HR Payslips");
crate::placeholder_page!(PayslipsAdmin, "Payslips Admin");
crate::placeholder_page!(EmployeeLeaves, "Employee Leaves");
crate::placeholder_page!(EmployeeOnboarding, "Employee Onboarding");
crate::placeholder_page!(EmployeePayslips, "Employee Payslips");
crate::placeholder_page!(EmployeeProfile, "Employee Profile");
crate::placeholder_page!(Reports, "Reports");
crate::placeholder_page!(Users, "Users");
crate::placeholder_page!(Admin, "Admin");
crate::placeholder_page!(AdminPosts, "Admin Posts");
crate::placeholder_page!(AdminLogs, "Admin Logs");

/// Route catch-all `/:..segments` — placeholder thủ công vì prop là Vec<String>
/// (macro `placeholder_page!` chỉ hỗ trợ prop String đơn).
#[component]
pub fn NotFound(segments: Vec<String>) -> Element {
    rsx! {
        Placeholder {
            name: format!("Trang /{} không tồn tại", segments.join("/"))
        }
    }
}
