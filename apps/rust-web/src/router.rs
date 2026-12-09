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

//! Router 40 route — giữ nguyên mọi path của bản Next.js cũ.
//! Tất cả route đã port sang Dioxus; catch-all dùng pages/not_found.rs.

use dioxus::prelude::*;

use crate::components::toast::ToastProvider;
use crate::pages::*;

#[derive(Clone, Routable, Debug, PartialEq)]
pub enum Route {
    // ---- Public/auth (13) ----
    #[route("/")]
    Home {},
    #[route("/login")]
    Login {},
    #[route("/jobs")]
    Jobs {},
    #[route("/jobs/:id")]
    JobDetail { id: String },
    #[route("/verify-email")]
    VerifyEmail {},
    #[route("/forgot-password")]
    ForgotPassword {},
    #[route("/reset-password")]
    ResetPassword {},
    #[route("/auth/callback")]
    AuthCallback {},
    #[route("/auth/verify-pending")]
    VerifyPending {},
    #[route("/cookies")]
    Cookies {},
    #[route("/privacy")]
    Privacy {},
    #[route("/terms")]
    Terms {},
    #[route("/:..segments")]
    NotFound { segments: Vec<String> },
    // ---- Portal (3) ----
    #[route("/portal")]
    Portal {},
    #[route("/portal/test")]
    PortalTest {},
    #[route("/portal/status")]
    PortalStatus {},
    // ---- Dashboard core (10) ----
    #[route("/dashboard")]
    Dashboard {},
    #[route("/dashboard/pipeline")]
    Pipeline {},
    #[route("/dashboard/pipeline/:id")]
    PipelineDetail { id: String },
    #[route("/dashboard/applications/:id")]
    ApplicationDetail { id: String },
    #[route("/dashboard/jobs")]
    DashboardJobs {},
    #[route("/dashboard/interviews")]
    Interviews {},
    #[route("/dashboard/evaluations")]
    Evaluations {},
    #[route("/dashboard/interviewer")]
    Interviewer {},
    #[route("/dashboard/my-applications")]
    MyApplications {},
    #[route("/dashboard/settings")]
    Settings {},
    // ---- HR/Admin (14) ----
    #[route("/dashboard/hr")]
    Hr {},
    #[route("/dashboard/hr/employees")]
    HrEmployees {},
    #[route("/dashboard/hr/leaves")]
    HrLeaves {},
    #[route("/dashboard/hr/onboarding")]
    HrOnboarding {},
    #[route("/dashboard/hr/payslips")]
    HrPayslips {},
    #[route("/dashboard/payslips/admin")]
    PayslipsAdmin {},
    #[route("/dashboard/employee/leaves")]
    EmployeeLeaves {},
    #[route("/dashboard/employee/onboarding")]
    EmployeeOnboarding {},
    #[route("/dashboard/employee/payslips")]
    EmployeePayslips {},
    #[route("/dashboard/employee/profile")]
    EmployeeProfile {},
    #[route("/dashboard/reports")]
    Reports {},
    #[route("/dashboard/users")]
    Users {},
    #[route("/dashboard/admin")]
    Admin {},
    #[route("/dashboard/admin/posts")]
    AdminPosts {},
    #[route("/dashboard/admin/logs")]
    AdminLogs {},
}

#[component]
pub fn App() -> Element {
    rsx! {
        ToastProvider {}
        Router::<Route> {}
    }
}
