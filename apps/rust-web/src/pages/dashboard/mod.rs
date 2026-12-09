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

//! Module dashboard core — port `apps/frontend/src/app/dashboard/**` sang Dioxus 0.6.
//! 10 route: Dashboard, Pipeline, PipelineDetail, ApplicationDetail, DashboardJobs,
//! Interviews, Evaluations, Interviewer, MyApplications, Settings.
//!
//! Các struct DTO của API đặt ở đây (module chung) — api.rs/types.rs KHÔNG sửa được.
//! Shell chung (sidebar/topbar theo role) nằm ở `shell.rs`; mỗi page wrap bằng
//! `DashboardShell` và tự guard role (hiện thông báo, không crash).

use serde::Deserialize;
use serde_json::Value;

mod application_detail;
mod dashboard;
mod evaluations;
mod interviewer;
mod interviews;
mod jobs;
mod my_applications;
mod pipeline;
mod pipeline_detail;
mod settings;
mod shell;

pub use application_detail::ApplicationDetail;
pub use dashboard::Dashboard;
pub use evaluations::Evaluations;
pub use interviewer::Interviewer;
pub use interviews::Interviews;
pub use jobs::DashboardJobs;
pub use my_applications::MyApplications;
pub use pipeline::Pipeline;
pub use pipeline_detail::PipelineDetail;
pub use settings::Settings;
pub use shell::DashboardShell;

// ---------- Shared DTO (serde, camelCase — port từ controllers cũ) ----------

/// Candidate (dùng trong application summary — findAll/findOne đã select sẵn).
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct CandidateInfo {
    pub id: String,
    #[serde(rename = "fullName")]
    pub full_name: Option<String>,
    pub email: Option<String>,
    pub phone: Option<String>,
    #[serde(rename = "cvUrl")]
    pub cv_url: Option<String>,
    pub skills: Option<Value>,
}

/// Application (summary — GET /applications, /candidates/applications-by-email).
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct ApplicationSummary {
    pub id: String,
    pub status: Option<String>,
    #[serde(rename = "appliedAt")]
    pub applied_at: Option<String>,
    #[serde(rename = "createdAt")]
    pub created_at: Option<String>,
    #[serde(rename = "candidateId")]
    pub candidate_id: Option<String>,
    pub notes: Option<String>,
    #[serde(rename = "evaluationScore")]
    pub evaluation_score: Option<f64>,
    #[serde(rename = "aiMatchingScore")]
    pub ai_matching_score: Option<f64>,
    pub ai_analysis: Option<Value>,
    pub candidate: Option<CandidateInfo>,
    #[serde(rename = "job")]
    pub job: Option<crate::types::PortalJob>,
    pub offer: Option<OfferInfo>,
}

/// Offer (trong application detail — select sẵn của applications.service).
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct OfferInfo {
    pub id: String,
    #[serde(rename = "applicationId")]
    pub application_id: String,
    #[serde(rename = "salaryOffered")]
    pub salary_offered: Option<f64>,
    pub benefits: Option<String>,
    pub status: Option<String>,
}

/// User ref (assignments / evaluations.interviewer).
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct UserRef {
    pub id: String,
    pub email: Option<String>,
    #[serde(rename = "fullName")]
    pub full_name: Option<String>,
    pub role: Option<String>,
}

/// Assignment của interview (user email/role trong findAll; +id trong findOne).
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct InterviewAssignment {
    pub user: Option<UserRef>,
}

/// Interview (GET /interviews).
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct InterviewInfo {
    pub id: String,
    #[serde(rename = "applicationId")]
    pub application_id: Option<String>,
    #[serde(rename = "scheduledAt")]
    pub scheduled_at: Option<String>,
    pub title: Option<String>,
    #[serde(rename = "meetingLink")]
    pub meeting_link: Option<String>,
    pub format: Option<String>,
    pub status: Option<String>,
    pub application: Option<ApplicationSummary>,
    pub assignments: Option<Vec<InterviewAssignment>>,
}

/// Evaluation (GET /evaluations/application/:id + POST /evaluations).
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct EvaluationInfo {
    pub id: String,
    #[serde(rename = "applicationId")]
    pub application_id: String,
    #[serde(rename = "interviewerId")]
    pub interviewer_id: Option<String>,
    pub skills_score: Option<f64>,
    pub attitude_score: Option<f64>,
    pub english_score: Option<f64>,
    #[serde(rename = "overallScore")]
    pub overall_score: Option<f64>,
    pub note: Option<String>,
    #[serde(rename = "isPassed")]
    pub is_passed: bool,
    pub interviewer: Option<UserRef>,
}

/// Stats dashboard (GET /reports/dashboard — trả đúng shape React dùng).
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct DashboardStats {
    #[serde(rename = "totalJobs")]
    pub total_jobs: Option<i64>,
    #[serde(rename = "totalApplications")]
    pub total_applications: Option<i64>,
    #[serde(rename = "pendingInterviews")]
    pub pending_interviews: Option<i64>,
    #[serde(rename = "totalUsers")]
    pub total_users: Option<i64>,
}

/// Đọc role từ ats_user (localStorage) — helper dùng chung cho guard các page.
pub fn current_role() -> Option<String> {
    crate::auth::load_user()
        .and_then(|u| u.get("role").and_then(|r| r.as_str()).map(str::to_string))
}

/// Role có quyền HR (React: isHR || isAdmin).
pub fn is_hr_admin() -> bool {
    matches!(current_role().as_deref(), Some("HR") | Some("ADMIN"))
}

/// Role interviewer (bao gồm admin xem được).
pub fn is_interviewer_or_admin() -> bool {
    matches!(
        current_role().as_deref(),
        Some("INTERVIEWER") | Some("ADMIN") | Some("HR")
    )
}

/// Format date "YYYY-MM-DD..." → "DD/MM/YYYY" cho các field datetime của API.
pub fn fmt_date(s: Option<String>) -> String {
    crate::types::format_date(s)
}

/// Format datetime ISO → "DD/MM/YYYY HH:MM" (vi-VN). Sai số → trả về raw.
pub fn fmt_datetime(s: Option<String>) -> String {
    let Some(d) = s else { return "—".to_string() };
    let d = d.trim();
    if d.len() < 10 {
        return d.to_string();
    }
    let date = fmt_date(Some(d.to_string()));
    let time = d.get(11..16).unwrap_or("00:00");
    format!("{date} {time}")
}
