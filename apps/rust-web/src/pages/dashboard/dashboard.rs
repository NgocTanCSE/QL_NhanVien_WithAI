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

//! Bảng điều khiển — "command center" dày thông tin cho HR/Admin.
//! Dữ liệu thật từ /reports/dashboard, /reports/funnel, /reports/sources,
//! /applications, /interviews, /jobs; nhân viên dùng /applications/my + số dư phép.

use dioxus::prelude::*;
use serde_json::Value;

use super::{current_role, fmt_datetime, ApplicationSummary, DashboardShell, InterviewInfo};
use crate::api;
use crate::auth;
use crate::components::icon::Icon;
use crate::router::Route;
use crate::types::{format_salary, JobDto};

fn status_meta(status: &str) -> (&'static str, &'static str) {
    match status {
        "NEW" => ("Mới", "badge badge-info"),
        "SCREENING" => ("Sàng lọc", "badge badge-info"),
        "REVIEWING" => ("Xem xét", "badge badge-warning"),
        "INTERVIEW" | "INTERVIEWING" => ("Phỏng vấn", "badge badge-warning"),
        "OFFER" => ("Offer", "badge badge-success"),
        "HIRED" | "ACCEPTED" => ("Đã tuyển", "badge badge-success"),
        "REJECTED" => ("Từ chối", "badge badge-danger"),
        _ => ("Đang xử lý", "badge badge-info"),
    }
}

fn initials(name: &str) -> String {
    let parts: Vec<&str> = name.split_whitespace().filter(|s| !s.is_empty()).collect();
    match (parts.first(), parts.last()) {
        (Some(a), Some(b)) if parts.len() > 1 => format!(
            "{}{}",
            a.chars().next().unwrap_or('?'),
            b.chars().next().unwrap_or('?')
        )
        .to_uppercase(),
        (Some(a), _) => a.chars().next().unwrap_or('?').to_string().to_uppercase(),
        _ => "?".to_string(),
    }
}

fn month_short(m: &str) -> &'static str {
    match m {
        "01" => "Th1",
        "02" => "Th2",
        "03" => "Th3",
        "04" => "Th4",
        "05" => "Th5",
        "06" => "Th6",
        "07" => "Th7",
        "08" => "Th8",
        "09" => "Th9",
        "10" => "Th10",
        "11" => "Th11",
        _ => "Th12",
    }
}

fn dist_value(v: &Value, key: &str, name: &str) -> i64 {
    v.get(key)
        .and_then(|a| a.as_array())
        .map(|arr| {
            arr.iter()
                .find(|x| x.get("name").and_then(|n| n.as_str()) == Some(name))
                .and_then(|x| x.get("value"))
                .and_then(|x| x.as_i64())
                .unwrap_or(0)
        })
        .unwrap_or(0)
}

fn pct(part: i64, total: i64) -> i64 {
    if total > 0 {
        ((part as f64 / total as f64) * 100.0).round() as i64
    } else {
        0
    }
}

fn kpi_card(label: &str, value: i64, meta: String, icon: &str, tone: &str) -> Element {
    rsx! {
        div { class: "kpi-card {tone}",
            div { class: "kpi-head",
                span { class: "kpi-icon", Icon { name: icon.to_string() } }
                span { class: "kpi-label", "{label}" }
            }
            div { class: "kpi-value", "{value}" }
            div { class: "kpi-meta", "{meta}" }
        }
    }
}

fn quick_tile(label: &str, sub: &str, icon: &str, route: Route) -> Element {
    rsx! {
        Link { to: route, class: "quick-tile",
            span { class: "quick-icon", Icon { name: icon.to_string() } }
            span { class: "quick-text",
                span { class: "quick-label", "{label}" }
                span { class: "quick-sub", "{sub}" }
            }
            Icon { name: "arrow-up-right", class: "icon quick-arrow" }
        }
    }
}

fn empty_row(text: &str) -> Element {
    rsx! {
        div { class: "mini-empty",
            Icon { name: "sparkles", class: "icon" }
            span { "{text}" }
        }
    }
}

#[component]
pub fn Dashboard() -> Element {
    let mut stats = use_signal(Value::default);
    let mut funnel = use_signal(Vec::<Value>::new);
    let mut sources = use_signal(Vec::<Value>::new);
    let mut apps = use_signal(Vec::<ApplicationSummary>::new);
    let mut interviews = use_signal(Vec::<InterviewInfo>::new);
    let mut jobs = use_signal(Vec::<JobDto>::new);
    let mut leave = use_signal(Value::default);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);

    let role = current_role().unwrap_or_default();
    let is_hr = matches!(role.as_str(), "ADMIN" | "HR");
    let is_interviewer = role == "INTERVIEWER";
    let is_employee = matches!(role.as_str(), "EMPLOYEE" | "CANDIDATE");
    let display_name = auth::load_user()
        .and_then(|u| {
            u.get("fullName")
                .or_else(|| u.get("full_name"))
                .and_then(|v| v.as_str())
                .map(str::to_string)
        })
        .filter(|v| !v.is_empty())
        .or_else(|| {
            auth::load_user()
                .and_then(|u| u.get("email").and_then(|e| e.as_str()).map(str::to_string))
                .map(|e| e.split('@').next().unwrap_or("bạn").to_string())
        })
        .unwrap_or_else(|| "bạn".to_string());

    use_effect(move || {
        let mut stats = stats;
        let mut funnel = funnel;
        let mut sources = sources;
        let mut apps = apps;
        let mut interviews = interviews;
        let mut jobs = jobs;
        let mut leave = leave;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        spawn(async move {
            loading.set(true);
            error.set(None);
            if is_hr {
                match api::get_json::<Value>("/reports/dashboard").await {
                    Ok(v) => stats.set(v),
                    Err(e) => error.set(Some(e.message)),
                }
                if let Ok(v) = api::get_json::<Vec<Value>>("/reports/funnel").await {
                    funnel.set(v);
                }
                if let Ok(v) = api::get_json::<Vec<Value>>("/reports/sources").await {
                    sources.set(v);
                }
                if let Ok(v) = api::get_json::<Vec<ApplicationSummary>>("/applications").await {
                    apps.set(v);
                }
                if let Ok(v) = api::get_json::<Vec<InterviewInfo>>("/interviews").await {
                    interviews.set(v);
                }
                if let Ok(v) = api::get_json::<Vec<JobDto>>("/jobs").await {
                    jobs.set(v);
                }
            } else {
                if let Ok(v) = api::get_json::<Vec<ApplicationSummary>>("/applications/my").await {
                    apps.set(v);
                }
                if is_interviewer {
                    if let Ok(v) = api::get_json::<Vec<InterviewInfo>>("/interviews").await {
                        interviews.set(v);
                    }
                }
                if is_employee {
                    if let Ok(v) = api::get_json::<Value>("/leaves/balance").await {
                        leave.set(v);
                    }
                }
            }
            loading.set(false);
        });
    });

    let stats_val = stats.read().clone();
    let funnel_val = funnel.read().clone();
    let sources_val = sources.read().clone();
    let apps_val = apps.read().clone();
    let interviews_val = interviews.read().clone();
    let jobs_val = jobs.read().clone();
    let leave_val = leave.read().clone();
    let error_val = error.read().clone();

    let total_jobs = stats_val
        .get("totalJobs")
        .and_then(|v| v.as_i64())
        .unwrap_or(0);
    let total_apps = stats_val
        .get("totalApplications")
        .and_then(|v| v.as_i64())
        .unwrap_or(apps_val.len() as i64);
    let total_candidates = stats_val
        .get("totalCandidates")
        .and_then(|v| v.as_i64())
        .unwrap_or(0);
    let pending_interviews = stats_val
        .get("pendingInterviews")
        .and_then(|v| v.as_i64())
        .unwrap_or(0);
    let total_users = stats_val
        .get("totalUsers")
        .and_then(|v| v.as_i64())
        .unwrap_or(0);
    let hired = dist_value(&stats_val, "statusDist", "HIRED");
    let scheduled_total = interviews_val
        .iter()
        .filter(|i| i.status.as_deref() == Some("SCHEDULED"))
        .count() as i64;
    let completed_interviews = interviews_val
        .iter()
        .filter(|i| i.status.as_deref() == Some("COMPLETED"))
        .count() as i64;

    // ---- Phễu trạng thái (tổng hợp từ funnel rows) ----
    let mut stages = [0_i64; 6];
    for row in &funnel_val {
        let get = |k: &str| row.get(k).and_then(|v| v.as_i64()).unwrap_or(0);
        stages[0] += get("new_count");
        stages[1] += get("screening_count");
        stages[2] += get("interview_count");
        stages[3] += get("offer_count");
        stages[4] += get("hired_count");
        stages[5] += get("rejected_count");
    }
    let funnel_total: i64 = stages.iter().sum();
    let stage_meta = [
        ("Mới", "#5f5a52", stages[0]),
        ("Sàng lọc", "#9a968d", stages[1]),
        ("Phỏng vấn", "#ffb27a", stages[2]),
        ("Offer", "#ff8a4c", stages[3]),
        ("Đã tuyển", "#f26d21", stages[4]),
        ("Từ chối", "#ff5a4e", stages[5]),
    ];
    let hired_rate = pct(stages[4], funnel_total);

    // ---- Nguồn ứng viên (donut) ----
    let source_total: i64 = sources_val
        .iter()
        .map(|s| s.get("count").and_then(|v| v.as_i64()).unwrap_or(0))
        .sum();
    let palette = [
        "#f26d21", "#ff9a5c", "#f2f1ed", "#9a968d", "#5f5a52", "#3a3630",
    ];
    let mut cursor = 0.0_f64;
    let mut stops: Vec<String> = Vec::new();
    for (i, s) in sources_val.iter().enumerate() {
        let count = s.get("count").and_then(|v| v.as_i64()).unwrap_or(0);
        let part = if source_total > 0 {
            count as f64 / source_total as f64 * 100.0
        } else {
            0.0
        };
        let start = cursor;
        cursor += part;
        stops.push(format!(
            "{} {:.1}% {:.1}%",
            palette[i % palette.len()],
            start,
            cursor
        ));
    }
    let donut_bg = if stops.is_empty() {
        "conic-gradient(#232326 0 100%)".to_string()
    } else {
        format!("conic-gradient({})", stops.join(", "))
    };

    // ---- Lịch phỏng vấn sắp tới ----
    let mut upcoming: Vec<InterviewInfo> = interviews_val
        .iter()
        .filter(|i| i.status.as_deref() == Some("SCHEDULED"))
        .cloned()
        .collect();
    upcoming.sort_by(|a, b| a.scheduled_at.cmp(&b.scheduled_at));
    let upcoming_count = upcoming.len();

    let employee_open = apps_val
        .iter()
        .filter(|a| {
            !matches!(
                a.status.as_deref(),
                Some("HIRED") | Some("ACCEPTED") | Some("REJECTED")
            )
        })
        .count() as i64;
    let leave_remaining = leave_val
        .get("remaining")
        .and_then(|v| v.as_i64())
        .unwrap_or(0);
    let count_for_job = |job_id: &str| {
        apps_val
            .iter()
            .filter(|a| a.job.as_ref().map(|j| j.id == job_id).unwrap_or(false))
            .count() as i64
    };

    rsx! {
        DashboardShell {
            // ---------- Hero / lời chào ----------
            section { class: "dash-hero",
                div { class: "dash-hero-copy",
                    span { class: "dash-eyebrow",
                        Icon { name: "sparkles", class: "icon" }
                        "Xin chào, {display_name}"
                    }
                    h1 { class: "page-title", "Bảng điều khiển" }
                    p { class: "page-subtitle",
                        if is_hr {
                            "Toàn cảnh tuyển dụng, nhân sự và vận hành trong một màn hình."
                        } else if is_interviewer {
                            "Lịch phỏng vấn và đánh giá ứng viên của bạn."
                        } else {
                            "Theo dõi hồ sơ ứng tuyển, nghỉ phép và phiếu lương."
                        }
                    }
                }
                div { class: "dash-hero-actions",
                    if is_hr {
                        Link { to: Route::Reports {}, class: "btn btn-secondary",
                            Icon { name: "chart" }
                            "Xem báo cáo"
                        }
                        Link { to: Route::DashboardJobs {}, class: "btn btn-primary",
                            Icon { name: "plus" }
                            "Đăng tin mới"
                        }
                    } else if is_interviewer {
                        Link { to: Route::Interviewer {}, class: "btn btn-primary",
                            Icon { name: "calendar" }
                            "Lịch của tôi"
                        }
                    } else {
                        Link { to: Route::Jobs {}, class: "btn btn-primary",
                            Icon { name: "search" }
                            "Tìm việc làm"
                        }
                    }
                }
            }

            if loading() {
                div { class: "kpi-grid-4",
                    for _ in 0..4 {
                        div { class: "kpi-card", div { class: "skeleton", style: "height:16px;width:45%;" } div { class: "skeleton", style: "height:30px;width:60%;margin-top:14px;" } div { class: "skeleton", style: "height:12px;width:70%;margin-top:12px;" } }
                    }
                }
            }
            if let Some(e) = error_val {
                div { class: "error", "{e}" }
            }

            if is_hr && !loading() {
                // ---------- KPI ----------
                div { class: "kpi-grid-4",
                    {kpi_card("Tin tuyển dụng", total_jobs, format!("{total_jobs} tin đang mở"), "briefcase", "tone-accent")}
                    {kpi_card("Hồ sơ ứng tuyển", total_apps, format!("{hired} đã tuyển · {}%", pct(hired, total_apps)), "file-text", "")}
                    {kpi_card("Phỏng vấn sắp tới", pending_interviews, format!("{scheduled_total} đã lên lịch"), "calendar", "")}
                    {kpi_card("Người dùng", total_users, format!("{total_candidates} ứng viên"), "users", "")}
                }

                // ---------- Phễu + nguồn ----------
                div { class: "dash-grid-3",
                    section { class: "panel span-2",
                        div { class: "panel-head",
                            div {
                                div { class: "panel-title", "Hiệu suất tuyển dụng" }
                                div { class: "panel-sub", "Phân bố hồ sơ theo từng giai đoạn" }
                            }
                            div { class: "panel-figure",
                                span { class: "panel-figure-value", "{hired_rate}%" }
                                span { class: "panel-figure-label", "tỷ lệ tuyển dụng" }
                            }
                        }
                        if funnel_total == 0 {
                            {empty_row("Chưa có hồ sơ để dựng phễu.")}
                        } else {
                            div { class: "funnel-bar",
                                for (_, color, count) in stage_meta {
                                    if count > 0 {
                                        div {
                                            class: "funnel-seg",
                                            style: "width:{pct(count, funnel_total)}%;background:{color};",
                                            title: "{count}"
                                        }
                                    }
                                }
                            }
                            div { class: "funnel-legend",
                                for (label, color, count) in stage_meta {
                                    div { class: "funnel-legend-item",
                                        span { class: "legend-dot", style: "background:{color};" }
                                        div { class: "funnel-legend-text",
                                            span { class: "funnel-legend-label", "{label}" }
                                            span { class: "funnel-legend-value", "{count}" }
                                        }
                                        span { class: "funnel-legend-pct", "{pct(count, funnel_total)}%" }
                                    }
                                }
                            }
                        }
                    }

                    section { class: "panel",
                        div { class: "panel-head",
                            div {
                                div { class: "panel-title", "Nguồn ứng viên" }
                                div { class: "panel-sub", "Kênh mang về hồ sơ" }
                            }
                        }
                        div { class: "donut-wrap",
                            div { class: "donut", style: "background:{donut_bg};",
                                div { class: "donut-center",
                                    div { class: "donut-value", "{source_total}" }
                                    div { class: "donut-label", "ứng viên" }
                                }
                            }
                        }
                        div { class: "source-list",
                            for (i, s) in sources_val.iter().enumerate() {
                                {
                                    let name = s.get("source").and_then(|v| v.as_str()).unwrap_or("Khác").to_string();
                                    let count = s.get("count").and_then(|v| v.as_i64()).unwrap_or(0);
                                    let color = palette[i % palette.len()];
                                    rsx! {
                                        div { class: "source-row",
                                            span { class: "legend-dot", style: "background:{color};" }
                                            span { class: "source-name", "{name}" }
                                            span { class: "source-count", "{count}" }
                                            span { class: "source-pct", "{pct(count, source_total)}%" }
                                        }
                                    }
                                }
                            }
                            if sources_val.is_empty() {
                                {empty_row("Chưa có dữ liệu nguồn.")}
                            }
                        }
                    }
                }

                // ---------- Hồ sơ gần đây + lịch ----------
                div { class: "dash-grid-3",
                    section { class: "panel span-2",
                        div { class: "panel-head",
                            div {
                                div { class: "panel-title", "Hồ sơ gần đây" }
                                div { class: "panel-sub", "Ứng viên mới nhất trong pipeline" }
                            }
                            Link { to: Route::Pipeline {}, class: "panel-link", "Mở pipeline", Icon { name: "arrow-right", class: "icon" } }
                        }
                        div { class: "feed",
                            for app in apps_val.iter().take(5) {
                                {
                                    let id = app.id.clone();
                                    let name = app.candidate.as_ref().and_then(|c| c.full_name.clone()).unwrap_or_else(|| "Ứng viên".to_string());
                                    let job = app.job.as_ref().and_then(|j| j.title.clone()).unwrap_or_default();
                                    let st = app.status.clone().unwrap_or_default();
                                    let (st_label, st_cls) = status_meta(&st);
                                    let when = fmt_datetime(app.applied_at.clone().or_else(|| app.created_at.clone()));
                                    rsx! {
                                        Link { key: "{id}", to: Route::ApplicationDetail { id: id.clone() }, class: "feed-row",
                                            div { class: "feed-avatar", "{initials(&name)}" }
                                            div { class: "feed-main",
                                                div { class: "feed-name", "{name}" }
                                                div { class: "feed-sub", "{job}" }
                                            }
                                            div { class: "feed-time", "{when}" }
                                            span { class: st_cls, "{st_label}" }
                                            Icon { name: "arrow-right", class: "icon feed-arrow" }
                                        }
                                    }
                                }
                            }
                            if apps_val.is_empty() {
                                {empty_row("Chưa có hồ sơ ứng tuyển nào.")}
                            }
                        }
                    }

                    section { class: "panel",
                        div { class: "panel-head",
                            div {
                                div { class: "panel-title", "Lịch phỏng vấn" }
                                div { class: "panel-sub", "{upcoming_count} buổi sắp tới" }
                            }
                            Link { to: Route::Interviews {}, class: "panel-link", "Tất cả", Icon { name: "arrow-right", class: "icon" } }
                        }
                        div { class: "agenda",
                            for iv in upcoming.iter().take(4) {
                                {
                                    let id = iv.id.clone();
                                    let when = iv.scheduled_at.clone().unwrap_or_default();
                                    let day = when.get(8..10).unwrap_or("--");
                                    let month = month_short(when.get(5..7).unwrap_or(""));
                                    let time = when.get(11..16).unwrap_or("--:--");
                                    let candidate = iv.application.as_ref().and_then(|a| a.candidate.as_ref()).and_then(|c| c.full_name.clone()).unwrap_or_else(|| "Ứng viên".to_string());
                                    let job = iv.application.as_ref().and_then(|a| a.job.as_ref()).and_then(|j| j.title.clone()).unwrap_or_default();
                                    rsx! {
                                        div { key: "{id}", class: "agenda-row",
                                            div { class: "agenda-date",
                                                span { class: "agenda-day", "{day}" }
                                                span { class: "agenda-month", "{month}" }
                                            }
                                            div { class: "agenda-main",
                                                div { class: "agenda-name", "{candidate}" }
                                                div { class: "agenda-sub", "{job}" }
                                            }
                                            div { class: "agenda-time", "{time}" }
                                        }
                                    }
                                }
                            }
                            if upcoming.is_empty() {
                                {empty_row("Không có buổi phỏng vấn sắp tới.")}
                            }
                        }
                    }
                }

                // ---------- Tin tuyển dụng + thao tác nhanh ----------
                div { class: "dash-grid-3",
                    section { class: "panel span-2",
                        div { class: "panel-head",
                            div {
                                div { class: "panel-title", "Tin tuyển dụng" }
                                div { class: "panel-sub", "Tiến độ tuyển theo đầu người" }
                            }
                            Link { to: Route::DashboardJobs {}, class: "panel-link", "Quản lý tin", Icon { name: "arrow-right", class: "icon" } }
                        }
                        div { class: "job-list",
                            for job in jobs_val.iter().take(4) {
                                {
                                    let id = job.id.clone();
                                    let title = job.title.clone();
                                    let dept = job.department.clone().unwrap_or_else(|| "Chưa có phòng ban".to_string());
                                    let status = job.status.clone().unwrap_or_default();
                                    let (st_label, st_cls) = match status.as_str() {
                                        "OPEN" => ("Đang mở", "badge badge-success"),
                                        "CLOSED" => ("Đã đóng", "badge badge-danger"),
                                        "DRAFT" => ("Nháp", "badge badge-info"),
                                        "PAUSED" => ("Tạm dừng", "badge badge-warning"),
                                        _ => ("Khác", "badge badge-info"),
                                    };
                                    let apps_count = {
                                        let counted = count_for_job(&job.id);
                                        if counted > 0 {
                                            counted
                                        } else {
                                            job.applications_count() as i64
                                        }
                                    };
                                    let head = job.head_count.unwrap_or(1).max(1);
                                    let fill = pct(apps_count as i64, head as i64).min(100);
                                    let salary = format_salary(job.salary_min, job.salary_max);
                                    rsx! {
                                        div { key: "{id}", class: "job-row",
                                            div { class: "job-row-icon", Icon { name: "briefcase" } }
                                            div { class: "job-row-main",
                                                div { class: "job-row-top",
                                                    span { class: "job-row-title", "{title}" }
                                                    span { class: st_cls, "{st_label}" }
                                                }
                                                div { class: "job-row-sub", "{dept} · {salary}" }
                                            }
                                            div { class: "job-row-stat",
                                                div { class: "job-row-count", "{apps_count}/{head}" }
                                                div { class: "job-row-progress",
                                                    div { class: "progress", div { class: "progress-bar", style: "width:{fill}%;" } }
                                                }
                                                div { class: "job-row-caption", "ứng viên" }
                                            }
                                        }
                                    }
                                }
                            }
                            if jobs_val.is_empty() {
                                {empty_row("Chưa có tin tuyển dụng.")}
                            }
                        }
                    }

                    section { class: "panel",
                        div { class: "panel-head",
                            div {
                                div { class: "panel-title", "Thao tác nhanh" }
                                div { class: "panel-sub", "Đi thẳng tới việc cần làm" }
                            }
                        }
                        div { class: "quick-grid",
                            {quick_tile("Đăng tin", "Tạo vị trí mới", "plus", Route::DashboardJobs {})}
                            {quick_tile("Pipeline", "Kéo thả ứng viên", "kanban", Route::Pipeline {})}
                            {quick_tile("Duyệt phép", "Đơn chờ xử lý", "leaf", Route::HrLeaves {})}
                            {quick_tile("Báo cáo", "Số liệu chi tiết", "chart", Route::Reports {})}
                        }
                        div { class: "panel-foot-note",
                            span { class: "live-dot" }
                            "Đồng bộ thời gian thực với API"
                        }
                    }
                }
            } else if !is_hr && !loading() {
                // ---------- Dashboard cá nhân ----------
                div { class: "kpi-grid-3",
                    if is_interviewer {
                        {kpi_card("Tổng lịch phỏng vấn", interviews_val.len() as i64, format!("{scheduled_total} sắp tới"), "calendar", "tone-accent")}
                        {kpi_card("Đã hoàn thành", completed_interviews, "buổi phỏng vấn".to_string(), "circle-check", "")}
                        {kpi_card("Đánh giá", scheduled_total, "lịch đang chờ".to_string(), "clipboard-check", "")}
                    } else {
                        {kpi_card("Hồ sơ đã nộp", apps_val.len() as i64, "tổng cộng".to_string(), "file-text", "tone-accent")}
                        {kpi_card("Đang xử lý", employee_open, "chờ phản hồi".to_string(), "clock", "")}
                        {kpi_card("Ngày phép còn lại", leave_remaining, "trên 12 ngày/năm".to_string(), "leaf", "")}
                    }
                }

                div { class: "dash-grid-3",
                    section { class: "panel span-2",
                        div { class: "panel-head",
                            div {
                                div { class: "panel-title",
                                    if is_interviewer { "Lịch phỏng vấn của tôi" } else { "Hồ sơ của tôi" }
                                }
                                div { class: "panel-sub",
                                    if is_interviewer { "Các buổi sắp tới và trạng thái" } else { "Tiến độ ứng tuyển mới nhất" }
                                }
                            }
                        }
                        if is_interviewer {
                            div { class: "agenda",
                                for iv in upcoming.iter().take(6) {
                                    {
                                        let id = iv.id.clone();
                                        let when = fmt_datetime(iv.scheduled_at.clone());
                                        let candidate = iv.application.as_ref().and_then(|a| a.candidate.as_ref()).and_then(|c| c.full_name.clone()).unwrap_or_else(|| "Ứng viên".to_string());
                                        let job = iv.application.as_ref().and_then(|a| a.job.as_ref()).and_then(|j| j.title.clone()).unwrap_or_default();
                                        rsx! {
                                            div { key: "{id}", class: "feed-row static",
                                                div { class: "feed-avatar", "{initials(&candidate)}" }
                                                div { class: "feed-main",
                                                    div { class: "feed-name", "{candidate}" }
                                                    div { class: "feed-sub", "{job}" }
                                                }
                                                div { class: "feed-time", "{when}" }
                                                span { class: "badge badge-info", "Sắp tới" }
                                            }
                                        }
                                    }
                                }
                                if upcoming.is_empty() {
                                    {empty_row("Chưa có lịch phỏng vấn.")}
                                }
                            }
                        } else {
                            div { class: "feed",
                                for app in apps_val.iter().take(6) {
                                    {
                                        let id = app.id.clone();
                                        let st = app.status.clone().unwrap_or_default();
                                        let (st_label, st_cls) = status_meta(&st);
                                        let title = app.job.as_ref().and_then(|j| j.title.clone()).unwrap_or_else(|| "Vị trí".to_string());
                                        let dept = app.job.as_ref().and_then(|j| j.department.clone()).unwrap_or_default();
                                        let when = fmt_datetime(app.applied_at.clone());
                                        rsx! {
                                            Link { key: "{id}", to: Route::MyApplications {}, class: "feed-row",
                                                div { class: "feed-avatar", Icon { name: "briefcase" } }
                                                div { class: "feed-main",
                                                    div { class: "feed-name", "{title}" }
                                                    div { class: "feed-sub", "{dept} · nộp {when}" }
                                                }
                                                span { class: st_cls, "{st_label}" }
                                                Icon { name: "arrow-right", class: "icon feed-arrow" }
                                            }
                                        }
                                    }
                                }
                                if apps_val.is_empty() {
                                    {empty_row("Bạn chưa nộp hồ sơ nào.")}
                                }
                            }
                        }
                    }
                    section { class: "panel",
                        div { class: "panel-head",
                            div {
                                div { class: "panel-title", "Thao tác nhanh" }
                                div { class: "panel-sub", "Dành cho bạn" }
                            }
                        }
                        div { class: "quick-grid",
                            if is_interviewer {
                                {quick_tile("Lịch của tôi", "Xem theo ngày", "calendar", Route::Interviewer {})}
                                {quick_tile("Đánh giá", "Gửi kết quả", "clipboard-check", Route::Evaluations {})}
                                {quick_tile("Trang chủ", "Về trang tuyển dụng", "home", Route::Home {})}
                                {quick_tile("Cài đặt", "Tài khoản & bảo mật", "settings", Route::Settings {})}
                            } else {
                                {quick_tile("Tìm việc", "Vị trí đang mở", "search", Route::Jobs {})}
                                {quick_tile("Hồ sơ", "Thông tin cá nhân", "user", Route::EmployeeProfile {})}
                                {quick_tile("Nghỉ phép", "Tạo đơn mới", "leaf", Route::EmployeeLeaves {})}
                                {quick_tile("Phiếu lương", "Xem & tải PDF", "wallet", Route::EmployeePayslips {})}
                            }
                        }
                    }
                }
            }
        }
    }
}
