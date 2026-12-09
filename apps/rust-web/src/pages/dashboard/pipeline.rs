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

//! Pipeline — port đầy đủ dashboard/pipeline/page.tsx:
//! filter theo job, search/date, stage tabs + counts, tạo ứng viên, đổi stage,
//! link chi tiết hồ sơ.

use dioxus::prelude::*;
use serde_json::json;

use super::{fmt_date, is_hr_admin, ApplicationSummary, DashboardShell};
use crate::api;
use crate::components::toast::{toast_err, toast_ok};
use crate::components::ui::{Input, Modal, Select};
use crate::router::Route;
use crate::types::JobDto;

const STAGES: [(&str, &str); 7] = [
    ("NEW", "Hồ sơ mới"),
    ("SCREENING", "Sàng lọc"),
    ("REVIEWING", "Đang duyệt"),
    ("INTERVIEW", "Phỏng vấn"),
    ("OFFER", "Mời làm việc"),
    ("HIRED", "Đã tuyển"),
    ("REJECTED", "Từ chối"),
];

const SOURCES: [(&str, &str); 4] = [
    ("DIRECT", "Direct"),
    ("FACEBOOK", "Facebook"),
    ("LINKEDIN", "LinkedIn"),
    ("OTHER", "Other"),
];

#[component]
pub fn Pipeline() -> Element {
    let mut jobs = use_signal(|| None::<Vec<JobDto>>);
    let mut apps = use_signal(|| None::<Vec<ApplicationSummary>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);

    let mut selected_job = use_signal(|| "ALL".to_string());
    let mut search = use_signal(String::new);
    let mut date_filter = use_signal(String::new);
    let mut active_stage = use_signal(|| "ALL".to_string());

    let mut modal_open = use_signal(|| false);
    let mut c_name = use_signal(String::new);
    let mut c_email = use_signal(String::new);
    let mut c_phone = use_signal(String::new);
    let mut c_source = use_signal(|| "DIRECT".to_string());
    let mut creating = use_signal(|| false);

    use_future(move || {
        let mut jobs = jobs;
        async move {
            if let Ok(v) = api::get_json::<Vec<JobDto>>("/jobs").await {
                jobs.set(Some(v));
            }
        }
    });

    use_effect(move || {
        let mut apps = apps;
        let mut error = error;
        let mut loading = loading;
        let job_id = selected_job();
        let _ = reload();
        spawn(async move {
            loading.set(true);
            let path = if job_id.is_empty() || job_id == "ALL" {
                "/applications".to_string()
            } else {
                format!("/applications?jobId={job_id}")
            };
            match api::get_json::<Vec<ApplicationSummary>>(&path).await {
                Ok(list) => {
                    apps.set(Some(list));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    });

    let change_stage: std::rc::Rc<dyn Fn(String, String)> = {
        let mut reload = reload;
        std::rc::Rc::new(move |app_id: String, new_stage: String| {
            let mut reload = reload;
            spawn(async move {
                match api::put_json::<serde_json::Value>(
                    &format!("/applications/{app_id}/status"),
                    &json!({ "status": new_stage }),
                )
                .await
                {
                    Ok(_) => {
                        toast_ok("Đã cập nhật giai đoạn");
                        reload.set(reload() + 1);
                    }
                    Err(e) => toast_err(e.message),
                }
            });
        })
    };

    let create_candidate = move |_| {
        let name = c_name.read().clone();
        let email = c_email.read().clone();
        if name.trim().is_empty() || email.trim().is_empty() {
            toast_err("Nhập họ tên và email");
            return;
        }
        let body = json!({
            "fullName": name,
            "email": email,
            "phone": if c_phone.read().is_empty() { serde_json::Value::Null } else { serde_json::Value::String(c_phone.read().clone()) },
            "source": c_source.read().clone(),
        });
        creating.set(true);
        spawn(async move {
            match api::post_json::<serde_json::Value>("/candidates", &body).await {
                Ok(_) => {
                    toast_ok("Đã tạo ứng viên mới");
                    modal_open.set(false);
                    c_name.set(String::new());
                    c_email.set(String::new());
                    c_phone.set(String::new());
                    c_source.set("DIRECT".to_string());
                }
                Err(e) => toast_err(e.message),
            }
            creating.set(false);
        });
    };

    let jobs_val = jobs.read().clone().unwrap_or_default();
    let apps_val = apps.read().clone().unwrap_or_default();
    let error_val = error.read().clone();
    let q = search.read().to_lowercase();
    let df = date_filter.read().clone();
    let stage = active_stage.read().clone();

    let filtered: Vec<ApplicationSummary> = apps_val
        .iter()
        .filter(|a| {
            let name = a
                .candidate
                .as_ref()
                .and_then(|c| c.full_name.clone())
                .unwrap_or_default()
                .to_lowercase();
            let email = a
                .candidate
                .as_ref()
                .and_then(|c| c.email.clone())
                .unwrap_or_default()
                .to_lowercase();
            let matches_q = q.is_empty() || name.contains(&q) || email.contains(&q);
            let matches_date = df.is_empty()
                || a.applied_at
                    .as_deref()
                    .map(|d| d.starts_with(&df))
                    .unwrap_or(false);
            matches_q && matches_date
        })
        .cloned()
        .collect();

    let stage_apps: Vec<ApplicationSummary> = filtered
        .iter()
        .filter(|a| stage == "ALL" || a.status.as_deref() == Some(stage.as_str()))
        .cloned()
        .collect();
    let allowed = is_hr_admin();
    let current_job = jobs_val
        .iter()
        .find(|j| j.id == selected_job())
        .and_then(|j| Some(j.title.clone()))
        .unwrap_or_else(|| "Tất cả vị trí".to_string());

    rsx! {
        DashboardShell {
            div { style: "display:flex;justify-content:space-between;gap:12px;align-items:flex-end;flex-wrap:wrap;",
                div {
                    h1 { class: "page-title", "Pipeline tuyển dụng" }
                    p { class: "page-subtitle", "Theo dõi ứng viên: {current_job}" }
                }
                button { class: "btn btn-primary", r#type: "button", onclick: move |_| modal_open.set(true), "+ Thêm ứng viên" }
            }

            if !allowed {
                div { class: "card", style: "max-width:none;margin-top:14px;", div { class: "hint", "Cần quyền HR/Admin." } }
            } else {
                div { style: "display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;align-items:flex-end;",
                    div { class: "field", style: "min-width:220px;margin-top:0;",
                        span { class: "label", "Vị trí" }
                        select { class: "input", value: "{selected_job}", onchange: move |e: FormEvent| selected_job.set(e.value()),
                            option { value: "ALL", "Tất cả vị trí" }
                            for j in jobs_val.iter() {
                                option { value: "{j.id}", "{j.title}" }
                            }
                        }
                    }
                    div { style: "flex:1;min-width:200px;",
                        Input { label: Some("Tìm ứng viên".to_string()), value: "{search}", placeholder: "Tên hoặc email...".to_string(), onchange: move |e: FormEvent| search.set(e.value()) }
                    }
                    div { class: "field", style: "min-width:160px;margin-top:0;",
                        span { class: "label", "Ngày ứng tuyển" }
                        input { class: "input", r#type: "date", value: "{date_filter}", oninput: move |e: FormEvent| date_filter.set(e.value()) }
                    }
                }

                div { style: "display:flex;gap:8px;flex-wrap:wrap;margin:16px 0;",
                    {
                        let all_active = stage == "ALL";
                        let bg = if all_active { "var(--accent)" } else { "transparent" };
                        let fg = if all_active { "#0b0b0c" } else { "var(--muted)" };
                        rsx! { button {
                            class: "btn", style: "height:34px;padding:0 14px;border:1px solid var(--line);background:{bg};color:{fg};",
                            onclick: move |_| active_stage.set("ALL".to_string()),
                            "Tất cả ({filtered.len()})"
                        } }
                    }
                    for (value, label) in STAGES {
                        {
                            let active = stage == value;
                            let count = filtered.iter().filter(|a| a.status.as_deref() == Some(value)).count();
                            let bg = if active { "var(--accent)" } else { "transparent" };
                            let fg = if active { "#0b0b0c" } else { "var(--muted)" };
                            rsx! { button {
                                class: "btn", style: "height:34px;padding:0 14px;border:1px solid var(--line);background:{bg};color:{fg};",
                                onclick: move |_| active_stage.set(value.to_string()),
                                "{label} ({count})"
                            } }
                        }
                    }
                }

                if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
                if let Some(e) = error_val { div { class: "error", "{e}" } }

                if stage_apps.is_empty() {
                    div { class: "empty-state",
                        div { class: "empty-state-title", "Chưa có ứng viên ở giai đoạn này" }
                        div { class: "empty-state-sub", "Thử chọn giai đoạn khác hoặc thêm ứng viên mới." }
                    }
                } else {
                    div { style: "display:grid; grid-template-columns:repeat(auto-fit, minmax(280px,1fr)); gap:14px;",
                        for app in stage_apps {
                            {
                                let app_id = app.id.clone();
                                let name = app.candidate.as_ref().and_then(|c| c.full_name.clone()).unwrap_or_else(|| "Ứng viên".to_string());
                                let email = app.candidate.as_ref().and_then(|c| c.email.clone()).unwrap_or_default();
                                let cv = app.candidate.as_ref().and_then(|c| c.cv_url.clone()).unwrap_or_default();
                                let job_title = app.job.as_ref().and_then(|j| j.title.clone()).unwrap_or_default();
                                let applied = fmt_date(app.applied_at.clone().or(app.created_at.clone()));
                                let score = app.ai_matching_score;
                                let status_now = app.status.clone().unwrap_or_else(|| "NEW".to_string());
                                let id_stage = app_id.clone();
                                let id_link = app_id.clone();
                                let change_stage = change_stage.clone();
                                rsx! {
                                    div { key: "{app_id}", class: "card", style: "max-width:none;",
                                        div { style: "display:flex;justify-content:space-between;gap:8px;align-items:flex-start;flex-wrap:wrap;",
                                            div {
                                                div { style: "font-weight:900;font-size:15px;", "{name}" }
                                                div { class: "hint", "{email}" }
                                            }
                                            if let Some(s) = score {
                                                span { class: "badge badge-success", "AI {s:.0}%" }
                                            }
                                        }
                                        div { class: "hint", "{job_title} · Nộp: {applied}" }
                                        div { style: "display:flex;gap:8px;margin-top:10px;align-items:center;flex-wrap:wrap;",
                                            if !cv.is_empty() {
                                                a { href: "{cv}", target: "_blank", rel: "noopener", class: "btn btn-ghost", "CV" }
                                            }
                                            Link { to: Route::ApplicationDetail { id: id_link }, class: "btn btn-secondary", "Chi tiết" }
                                        }
                                        div { class: "field", style: "margin-top:10px;",
                                            span { class: "label", "Giai đoạn" }
                                            select {
                                                class: "input", value: "{status_now}",
                                                onchange: move |e: FormEvent| change_stage(id_stage.clone(), e.value()),
                                                for (v, l) in STAGES {
                                                    option { value: "{v}", selected: v == status_now.as_str(), "{l}" }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            Modal {
                open: modal_open(),
                title: Some("Thêm ứng viên mới".to_string()),
                description: Some("Nhập thông tin cơ bản; email xác thực sẽ được gửi.".to_string()),
                on_close: move |_| modal_open.set(false),
                div {
                    Input { label: Some("Họ và tên".to_string()), value: "{c_name}", onchange: move |e: FormEvent| c_name.set(e.value()) }
                    Input { label: Some("Email".to_string()), r#type: "email".to_string(), value: "{c_email}", onchange: move |e: FormEvent| c_email.set(e.value()) }
                    Input { label: Some("Số điện thoại".to_string()), value: "{c_phone}", onchange: move |e: FormEvent| c_phone.set(e.value()) }
                    Select {
                        label: Some("Nguồn".to_string()),
                        value: "{c_source}",
                        options: SOURCES.iter().map(|(v, l)| (v.to_string(), l.to_string())).collect(),
                        onchange: move |e: FormEvent| c_source.set(e.value()),
                    }
                    button { class: "btn btn-primary", style: "margin-top:12px;width:100%;", disabled: creating(), onclick: create_candidate,
                        if creating() { "Đang tạo..." } else { "Tạo ứng viên" }
                    }
                }
            }
        }
    }
}
