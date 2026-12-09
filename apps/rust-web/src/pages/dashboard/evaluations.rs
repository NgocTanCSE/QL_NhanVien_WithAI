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

//! Evaluations — port đầy đủ dashboard/evaluations/page.tsx:
//! list interview COMPLETED, form scorecard 3 đầu điểm + note + pass, gửi
//! POST /evaluations; xem lại đánh giá theo applicationId.

use dioxus::prelude::*;
use serde_json::{json, Value};

use super::{fmt_datetime, is_interviewer_or_admin, DashboardShell, InterviewInfo};
use crate::api;
use crate::auth;
use crate::components::toast::{toast_err, toast_ok};
use crate::components::ui::{Input, Modal, Table, Textarea};

#[component]
pub fn Evaluations() -> Element {
    let mut list = use_signal(|| None::<Vec<InterviewInfo>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);

    let mut open = use_signal(|| false);
    let mut selected_app = use_signal(String::new);
    let mut selected_label = use_signal(String::new);
    let mut skills = use_signal(|| "3".to_string());
    let mut attitude = use_signal(|| "3".to_string());
    let mut english = use_signal(|| "3".to_string());
    let mut note = use_signal(String::new);
    let mut is_passed = use_signal(|| false);
    let mut submitting = use_signal(|| false);

    let mut lookup_app = use_signal(String::new);
    let mut evals = use_signal(|| None::<Vec<Value>>);
    let mut evals_error = use_signal(|| None::<String>);
    let mut loading_evals = use_signal(|| false);

    use_effect(move || {
        let mut list = list;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        spawn(async move {
            loading.set(true);
            match api::get_json::<Vec<InterviewInfo>>("/interviews").await {
                Ok(v) => {
                    list.set(Some(v));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    });

    let load_evals = move |_| {
        let id = lookup_app.read().trim().to_string();
        if id.is_empty() {
            evals_error.set(Some("Nhập applicationId".into()));
            return;
        }
        loading_evals.set(true);
        evals_error.set(None);
        spawn(async move {
            match api::get_json::<Vec<Value>>(&format!("/evaluations/application/{id}")).await {
                Ok(v) => evals.set(Some(v)),
                Err(e) => evals_error.set(Some(e.message)),
            }
            loading_evals.set(false);
        });
    };

    let open_eval: std::rc::Rc<dyn Fn(String, String)> = {
        let mut selected_app = selected_app;
        let mut selected_label = selected_label;
        let mut skills = skills;
        let mut attitude = attitude;
        let mut english = english;
        let mut note = note;
        let mut is_passed = is_passed;
        let mut open = open;
        std::rc::Rc::new(move |app_id: String, label: String| {
            let mut selected_app = selected_app;
            let mut selected_label = selected_label;
            let mut skills = skills;
            let mut attitude = attitude;
            let mut english = english;
            let mut note = note;
            let mut is_passed = is_passed;
            let mut open = open;
            selected_app.set(app_id);
            selected_label.set(label);
            skills.set("3".to_string());
            attitude.set("3".to_string());
            english.set("3".to_string());
            note.set(String::new());
            is_passed.set(false);
            open.set(true);
        })
    };

    let submit = move |_| {
        let app_id = selected_app.read().clone();
        let interviewer = auth::load_user()
            .as_ref()
            .and_then(|u| u.get("id"))
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        if app_id.is_empty() || interviewer.is_empty() {
            toast_err("Thiếu applicationId hoặc interviewerId");
            return;
        }
        let body = json!({
            "applicationId": app_id,
            "interviewerId": interviewer,
            "skillsScore": skills.read().parse::<i32>().unwrap_or(3),
            "attitudeScore": attitude.read().parse::<i32>().unwrap_or(3),
            "englishScore": english.read().parse::<i32>().unwrap_or(3),
            "note": if note.read().is_empty() { Value::Null } else { Value::String(note.read().clone()) },
            "isPassed": is_passed(),
        });
        submitting.set(true);
        spawn(async move {
            match api::post_json::<Value>("/evaluations", &body).await {
                Ok(_) => {
                    toast_ok("Đã gửi đánh giá");
                    open.set(false);
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
            submitting.set(false);
        });
    };

    let list_val = list.read().clone().unwrap_or_default();
    let error_val = error.read().clone();
    let evals_val = evals.read().clone();
    let evals_error_val = evals_error.read().clone();
    let completed: Vec<InterviewInfo> = list_val
        .iter()
        .filter(|iv| iv.status.as_deref() == Some("COMPLETED"))
        .cloned()
        .collect();
    let allowed = is_interviewer_or_admin();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Đánh giá & Phản hồi" }
            p { class: "page-subtitle", "Các buổi phỏng vấn đã hoàn thành cần scorecard." }
            if !allowed {
                div { class: "card", style: "max-width:none;margin-top:16px;", div { class: "hint", "Cần quyền INTERVIEWER/HR/Admin." } }
            } else {
                if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
                if let Some(e) = error_val { div { class: "error", "{e}" } }

                div { style: "margin-top:16px;",
                    Table {
                        thead { tr { th { "Ứng viên & Vị trí" } th { "Thời gian" } th { "Trạng thái" } th { style: "text-align:right;", "Hành động" } } }
                        tbody {
                            if completed.is_empty() {
                                tr { td { colspan: "4", class: "hint", style: "text-align:center;padding:36px;", "Không có buổi phỏng vấn nào đã hoàn thành." } }
                            }
                            for iv in completed {
                                {
                                    let iv_id = iv.id.clone();
                                    let app_id = iv.application_id.clone().unwrap_or_default();
                                    let candidate = iv.application.as_ref().and_then(|a| a.candidate.as_ref()).and_then(|c| c.full_name.clone()).unwrap_or_else(|| "Ứng viên".to_string());
                                    let job = iv.application.as_ref().and_then(|a| a.job.as_ref()).and_then(|j| j.title.clone()).unwrap_or_default();
                                    let title = iv.title.clone().unwrap_or_default();
                                    let label = format!("{candidate} — {job}");
                                    let when = fmt_datetime(iv.scheduled_at.clone());
                                    let open_eval = open_eval.clone();
                                    rsx! {
                                        tr { key: "{iv_id}",
                                            td {
                                                div { style: "font-weight:800;", "{candidate}" }
                                                div { class: "hint", "{job} · {title}" }
                                            }
                                            td { class: "nowrap", "{when}" }
                                            td { span { class: "badge badge-success", "Đã hoàn thành" } }
                                            td { style: "text-align:right;",
                                                button { class: "btn btn-primary", r#type: "button", onclick: move |_| open_eval(app_id.clone(), label.clone()), "Viết đánh giá →" }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                div { class: "card", style: "max-width:none; margin-top:18px;",
                    div { class: "card-title", style: "font-size:16px;", "Tra cứu đánh giá theo hồ sơ" }
                    div { style: "display:flex;gap:10px;margin-top:8px;align-items:flex-end;flex-wrap:wrap;",
                        div { style: "flex:1;min-width:220px;",
                            Input { label: Some("Application ID".to_string()), value: "{lookup_app}", placeholder: "UUID hồ sơ".to_string(), onchange: move |e: FormEvent| lookup_app.set(e.value()) }
                        }
                        button { class: "btn btn-secondary", r#type: "button", disabled: loading_evals(), onclick: load_evals, "Tải đánh giá" }
                    }
                    if let Some(e) = evals_error_val { div { class: "error", "{e}" } }
                    if let Some(items) = evals_val {
                        if items.is_empty() {
                            div { class: "hint", "Chưa có đánh giá cho hồ sơ này." }
                        }
                        for ev in items {
                            {
                                let id = ev.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let overall = ev.get("overallScore").and_then(|v| v.as_f64()).unwrap_or(0.0);
                                let s = ev.get("skillsScore").and_then(|v| v.as_f64()).unwrap_or(0.0);
                                let a = ev.get("attitudeScore").and_then(|v| v.as_f64()).unwrap_or(0.0);
                                let e = ev.get("englishScore").and_then(|v| v.as_f64()).unwrap_or(0.0);
                                let n = ev.get("note").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let passed = ev.get("isPassed").and_then(|v| v.as_bool()).unwrap_or(false);
                                let email = ev.pointer("/interviewer/email").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                rsx! {
                                    div { key: "{id}", style: "margin-top:10px;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--surface-2);",
                                        div { style: "display:flex;justify-content:space-between;gap:10px;",
                                            div { style: "font-weight:800;", "Điểm tổng: {overall:.2} / 5" }
                                            span { class: if passed { "badge badge-success" } else { "badge badge-danger" }, if passed { "Đạt" } else { "Không đạt" } }
                                        }
                                        div { class: "hint", "Kỹ năng {s:.0} · Thái độ {a:.0} · Tiếng Anh {e:.0} · {email}" }
                                        if !n.is_empty() { div { class: "hint", "{n}" } }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            Modal {
                open: open(),
                title: Some("Viết đánh giá phỏng vấn".to_string()),
                description: Some(selected_label()),
                on_close: move |_| open.set(false),
                div { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:10px;",
                    Input { label: Some("Kỹ năng (1-5)".to_string()), r#type: "number".to_string(), value: "{skills}", onchange: move |e: FormEvent| skills.set(e.value()) }
                    Input { label: Some("Thái độ (1-5)".to_string()), r#type: "number".to_string(), value: "{attitude}", onchange: move |e: FormEvent| attitude.set(e.value()) }
                    Input { label: Some("Tiếng Anh (1-5)".to_string()), r#type: "number".to_string(), value: "{english}", onchange: move |e: FormEvent| english.set(e.value()) }
                }
                Textarea { label: Some("Ghi chú".to_string()), value: "{note}", placeholder: "Nhận xét về ứng viên...".to_string(), onchange: move |e: FormEvent| note.set(e.value()) }
                label { class: "field-inline", style: "display:flex;align-items:center;gap:8px;margin-top:12px;",
                    input { r#type: "checkbox", checked: is_passed(), onchange: move |e: FormEvent| is_passed.set(e.checked()) }
                    span { class: "hint", style: "margin:0;", "Đạt yêu cầu" }
                }
                button { class: "btn btn-primary", style: "margin-top:14px;width:100%;", disabled: submitting(), onclick: submit,
                    if submitting() { "Đang gửi..." } else { "Gửi đánh giá" }
                }
            }
        }
    }
}
