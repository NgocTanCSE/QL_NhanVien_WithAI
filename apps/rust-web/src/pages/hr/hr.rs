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

//! `Hr` — dashboard HR (port dashboard/hr/page.tsx).
//! GET /reports/dashboard (stats + statusDist) + GET /applications?status=NEW,
//! 4 métics, shortcut HRIS, danh sách hồ sơ mới chờ duyệt (PUT status, xuất CSV).

use dioxus::prelude::*;
use serde::Deserialize;

use super::helpers::download_csv;
use crate::api;
use crate::components::icon::Icon;
use crate::components::toast::{toast_err, toast_ok};
use crate::components::ui::{Input, Table, Textarea};
use crate::pages::dashboard::ApplicationSummary;
use crate::pages::dashboard::{is_hr_admin, DashboardShell};
use crate::router::Route;

#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
struct HrStats {
    total_jobs: Option<i64>,
    total_applications: Option<i64>,
    pending_interviews: Option<i64>,
    total_users: Option<i64>,
    status_dist: Option<Vec<serde_json::Value>>,
}

fn stat_i64(v: &serde_json::Value, key: &str) -> i64 {
    v.get(key).and_then(|x| x.as_i64()).unwrap_or(0)
}

#[component]
pub fn Hr() -> Element {
    let mut stats = use_signal(|| None::<HrStats>);
    let mut apps = use_signal(|| None::<Vec<ApplicationSummary>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);

    let mut job_title = use_signal(String::new);
    let mut job_dept = use_signal(String::new);
    let mut job_desc = use_signal(String::new);
    let mut job_salary_min = use_signal(String::new);
    let mut job_salary_max = use_signal(String::new);
    let mut job_headcount = use_signal(|| "1".to_string());
    let mut job_deadline = use_signal(String::new);
    let mut creating_job = use_signal(|| false);

    let mut bulk_cv = use_signal(String::new);
    let mut bulk_jd = use_signal(String::new);
    let mut bulk_loading = use_signal(|| false);

    use_effect(move || {
        let mut stats = stats;
        let mut apps = apps;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        spawn(async move {
            loading.set(true);
            match api::get_json::<HrStats>("/reports/dashboard").await {
                Ok(s) => stats.set(Some(s)),
                Err(e) => error.set(Some(e.message)),
            }
            match api::get_json::<Vec<ApplicationSummary>>("/applications?status=NEW").await {
                Ok(list) => apps.set(Some(list)),
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    });

    let update_status = move |id: String, status: String| {
        let mut apps = apps;
        spawn(async move {
            match api::put_json::<serde_json::Value>(
                &format!("/applications/{id}/status"),
                &serde_json::json!({ "status": status }),
            )
            .await
            {
                Ok(_) => {
                    toast_ok("Cập nhật trạng thái thành công");
                    if let Ok(list) =
                        api::get_json::<Vec<ApplicationSummary>>("/applications?status=NEW").await
                    {
                        apps.set(Some(list));
                    }
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let export_csv = move |_| {
        let apps = apps.read().clone().unwrap_or_default();
        if apps.is_empty() {
            toast_err("Không có dữ liệu để xuất CSV");
            return;
        }
        let rows = apps
            .iter()
            .map(|a| {
                vec![
                    a.candidate
                        .as_ref()
                        .and_then(|c| c.full_name.clone())
                        .unwrap_or_default(),
                    a.candidate
                        .as_ref()
                        .and_then(|c| c.email.clone())
                        .unwrap_or_default(),
                    a.job
                        .as_ref()
                        .and_then(|j| j.title.clone())
                        .unwrap_or_default(),
                    format!("{}", a.ai_matching_score.unwrap_or(0.0)),
                ]
            })
            .collect::<Vec<_>>();
        download_csv(
            "recent_applications.csv",
            &["Tên Ứng viên", "Email", "Vị trí", "AI Match %"],
            &rows,
        );
        toast_ok("Đã tải file CSV");
    };

    let create_job = move |_| {
        let t = job_title.read().clone();
        let d = job_dept.read().clone();
        if t.trim().is_empty() || d.trim().is_empty() {
            toast_err("Nhập tiêu đề và phòng ban");
            return;
        }
        let smin = job_salary_min
            .read()
            .parse::<f64>()
            .ok()
            .filter(|v| *v > 0.0);
        let smax = job_salary_max
            .read()
            .parse::<f64>()
            .ok()
            .filter(|v| *v > 0.0);
        if let (Some(a), Some(b)) = (smin, smax) {
            if a > b {
                toast_err("Lương tối thiểu không thể lớn hơn lương tối đa");
                return;
            }
        }
        let dl = job_deadline.read().clone();
        let body = serde_json::json!({
            "title": t,
            "department": d,
            "description": job_desc.read().clone(),
            "salaryMin": smin,
            "salaryMax": smax,
            "headcount": job_headcount.read().parse::<i32>().unwrap_or(1),
            "status": "OPEN",
            "deadline": if dl.is_empty() { serde_json::Value::Null } else { serde_json::Value::String(dl) },
        });
        creating_job.set(true);
        spawn(async move {
            match api::post_json::<serde_json::Value>("/jobs", &body).await {
                Ok(_) => {
                    toast_ok("Đã đăng tin tuyển dụng");
                    job_title.set(String::new());
                    job_dept.set(String::new());
                    job_desc.set(String::new());
                    job_salary_min.set(String::new());
                    job_salary_max.set(String::new());
                    job_headcount.set("1".to_string());
                    job_deadline.set(String::new());
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
            creating_job.set(false);
        });
    };

    let bulk_ai = move |_| {
        let cv = bulk_cv.read().clone();
        let jd = bulk_jd.read().clone();
        if cv.trim().is_empty() || jd.trim().is_empty() {
            toast_err("Nhập đầy đủ nội dung CV và mô tả công việc");
            return;
        }
        bulk_loading.set(true);
        spawn(async move {
            match api::post_json::<serde_json::Value>(
                "/ai/bulk-cv",
                &serde_json::json!({ "jobs": [{ "cvText": cv, "jobDescription": jd }] }),
            )
            .await
            {
                Ok(_) => {
                    toast_ok("Đã gửi phân tích CV");
                    bulk_cv.set(String::new());
                    bulk_jd.set(String::new());
                }
                Err(e) => toast_err(e.message),
            }
            bulk_loading.set(false);
        });
    };

    let stats_val = stats.read().clone();
    let apps_val = apps.read().clone().unwrap_or_default();
    let loading_val = loading();
    let error_val = error.read().clone();
    // Hồ sơ mới = entry statusDist tên NEW.
    let new_count = stats_val
        .as_ref()
        .and_then(|s| s.status_dist.as_ref())
        .map(|dist| {
            dist.iter()
                .find(|v| v.get("name").and_then(|n| n.as_str()) == Some("NEW"))
                .and_then(|v| v.get("value").and_then(|x| x.as_i64()))
                .unwrap_or(0)
        })
        .unwrap_or(0);
    let allowed = is_hr_admin();

    let rows: Vec<(String, String, String, String, f64, String)> = apps_val
        .iter()
        .map(|app| {
            (
                app.id.clone(),
                app.candidate
                    .as_ref()
                    .and_then(|c| c.full_name.clone())
                    .unwrap_or_default(),
                app.candidate
                    .as_ref()
                    .and_then(|c| c.email.clone())
                    .unwrap_or_default(),
                app.job
                    .as_ref()
                    .and_then(|j| j.title.clone())
                    .unwrap_or_default(),
                app.ai_matching_score.unwrap_or(0.0),
                if app.ai_matching_score.unwrap_or(0.0) > 80.0 {
                    "badge badge-success".to_string()
                } else {
                    "badge badge-info".to_string()
                },
            )
        })
        .collect();
    let apps_empty = rows.is_empty();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Workspace Nhân Sự" }
            p { class: "page-subtitle", "Tổng quan tuyển dụng và quản trị nhân sự." }
            if !allowed {
                div { class: "error", style: "margin-top:14px;",
                    "Quyền không đủ — cần vai trò HR hoặc ADMIN để xem trang này." }
            }
            if loading_val { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            if let Some(e) = error_val { div { class: "error", "{e}" } }

            // ---------- Metrics ----------
            div { class: "kpi-grid-4",
                {
                    let metrics = [
                        ("Tin tuyển dụng", stats_val.as_ref().and_then(|s| s.total_jobs).unwrap_or(0), "tin đang mở", "briefcase", "tone-accent"),
                        ("Hồ sơ mới", new_count, "chờ duyệt", "file-text", ""),
                        ("Phỏng vấn sắp tới", stats_val.as_ref().and_then(|s| s.pending_interviews).unwrap_or(0), "đã lên lịch", "calendar", ""),
                        ("Nhân viên", stats_val.as_ref().and_then(|s| s.total_users).unwrap_or(0), "tài khoản hệ thống", "users", ""),
                    ];
                    rsx! {
                        for (label, value, meta, icon, tone) in metrics {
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
                }
            }

            // ---------- HRIS shortcuts ----------
            div { class: "shortcut-grid",
                Link { to: Route::Users {}, class: "shortcut-card",
                    span { class: "shortcut-icon", Icon { name: "users" } }
                    span { class: "shortcut-body",
                        span { class: "shortcut-title", "Quản lý nhân sự" }
                        span { class: "shortcut-sub", "Danh sách nhân viên, hồ sơ & lương" }
                    }
                    Icon { name: "arrow-up-right", class: "icon shortcut-arrow" }
                }
                Link { to: Route::HrLeaves {}, class: "shortcut-card",
                    span { class: "shortcut-icon", Icon { name: "leaf" } }
                    span { class: "shortcut-body",
                        span { class: "shortcut-title", "Duyệt nghỉ phép" }
                        span { class: "shortcut-sub", "Xem và phê duyệt đơn từ nhân viên" }
                    }
                    Icon { name: "arrow-up-right", class: "icon shortcut-arrow" }
                }
                Link { to: Route::HrPayslips {}, class: "shortcut-card",
                    span { class: "shortcut-icon", Icon { name: "wallet" } }
                    span { class: "shortcut-body",
                        span { class: "shortcut-title", "Quản lý lương" }
                        span { class: "shortcut-sub", "Chốt lương và theo dõi chi phí" }
                    }
                    Icon { name: "arrow-up-right", class: "icon shortcut-arrow" }
                }
            }

            // ---------- Create job + Bulk AI ----------
            div { class: "split-grid", style: "margin-top:18px;",
                div { class: "card", style: "max-width:none;",
                    div { class: "card-title", style: "font-size:16px;", "Đăng tin tuyển dụng" }
                    Input { label: Some("Tiêu đề".to_string()), value: "{job_title}", onchange: move |e: FormEvent| job_title.set(e.value()) }
                    div { style: "display:grid;grid-template-columns:1fr 1fr;gap:10px;",
                        Input { label: Some("Phòng ban".to_string()), value: "{job_dept}", onchange: move |e: FormEvent| job_dept.set(e.value()) }
                        Input { label: Some("Hạn chót".to_string()), r#type: "date".to_string(), value: "{job_deadline}", onchange: move |e: FormEvent| job_deadline.set(e.value()) }
                    }
                    div { style: "display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;",
                        Input { label: Some("Lương min".to_string()), r#type: "number".to_string(), value: "{job_salary_min}", onchange: move |e: FormEvent| job_salary_min.set(e.value()) }
                        Input { label: Some("Lương max".to_string()), r#type: "number".to_string(), value: "{job_salary_max}", onchange: move |e: FormEvent| job_salary_max.set(e.value()) }
                        Input { label: Some("Chỉ tiêu".to_string()), r#type: "number".to_string(), value: "{job_headcount}", onchange: move |e: FormEvent| job_headcount.set(e.value()) }
                    }
                    Textarea { label: Some("Mô tả".to_string()), value: "{job_desc}", placeholder: "Mô tả yêu cầu và quyền lợi...".to_string(), onchange: move |e: FormEvent| job_desc.set(e.value()) }
                    button { class: "btn btn-primary", style: "margin-top:10px;width:100%;", disabled: creating_job(), onclick: create_job,
                        if creating_job() { "Đang đăng..." } else { "Đăng tin" }
                    }
                }
                div { class: "card", style: "max-width:none;",
                    div { class: "card-title", style: "font-size:16px;", "Phân tích CV bằng AI" }
                    div { class: "hint", "Dán CV và mô tả công việc để chấm điểm phù hợp." }
                    Textarea { label: Some("Nội dung CV".to_string()), value: "{bulk_cv}", placeholder: "Dán nội dung CV vào đây...".to_string(), onchange: move |e: FormEvent| bulk_cv.set(e.value()) }
                    Textarea { label: Some("Mô tả công việc".to_string()), value: "{bulk_jd}", placeholder: "Dán mô tả công việc vào đây...".to_string(), onchange: move |e: FormEvent| bulk_jd.set(e.value()) }
                    button { class: "btn btn-secondary", style: "margin-top:10px;width:100%;", disabled: bulk_loading(), onclick: bulk_ai,
                        if bulk_loading() { "Đang gửi..." } else { "Gửi phân tích" }
                    }
                }
            }

            // ---------- Recent applications ----------
            div { class: "card", style: "margin-top:18px; max-width:none;",
                div { style: "display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;",
                    div { style: "font-weight:800; min-width:0;", "Hồ sơ mới chờ duyệt" }
                    div { style: "display:flex; gap:8px; align-items:center; flex-wrap:wrap;",
                        button { class: "btn btn-ghost", r#type: "button", onclick: export_csv, "Xuất CSV" }
                        Link { to: Route::DashboardJobs {}, style: "font-size:13px; font-weight:700; color:var(--accent);", "Xem tất cả" }
                    }
                }
                Table {
                    thead {
                        tr {
                            th { "Ứng viên" }
                            th { "Vị trí" }
                            th { "AI Match" }
                            th { style: "text-align:right;", "Thao tác" }
                        }
                    }
                    tbody {
                        if apps_empty {
                            tr { td { colspan: "4", class: "hint", style: "text-align:center; padding:40px;", "Chưa có hồ sơ mới nào cần duyệt" } }
                        }
                        for (app_id, name, email, title, score, badge_class) in rows {
                            {
                            let accept_id = app_id.clone();
                            let reject_id = app_id.clone();
                            rsx! {
                            tr { key: "{app_id}",
                                td {
                                    div { style: "display:flex; align-items:center; gap:10px;",
                                        div { style: "width:28px; height:28px; border-radius:50%; background:var(--surface-2); display:flex; align-items:center; justify-content:center; font-weight:800; color:var(--muted);", "{name.chars().next().unwrap_or('?')}" }
                                        div {
                                            div { style: "font-weight:700;", "{name}" }
                                            div { class: "hint", "{email}" }
                                        }
                                    }
                                }
                                td {
                                    div { style: "font-weight:700;", "{title}" }
                                    div { class: "hint", "Ứng tuyển từ {email}" }
                                }
                                td { style: "text-align:center;", span { class: badge_class, "{score}%" } }
                                td { style: "text-align:right;",
                                    div { style: "display:flex; justify-content:flex-end; gap:8px;",
                                        button { class: "btn btn-ghost", r#type: "button", onclick: move |_| update_status(accept_id.clone(), "REVIEWING".to_string()), "Duyệt" }
                                        button { class: "btn btn-danger", r#type: "button", onclick: move |_| update_status(reject_id.clone(), "REJECTED".to_string()), "Từ chối" }
                                    }
                                }
                            }
                            } }
                        }
                    }
                }
            }
        }
    }
}
