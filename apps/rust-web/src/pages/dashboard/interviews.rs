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

//! Interviews — port đầy đủ dashboard/interviews/page.tsx:
//! list + calendar toggle, meeting link, người phỏng vấn, trạng thái.

use dioxus::prelude::*;

use super::{fmt_date, fmt_datetime, is_interviewer_or_admin, DashboardShell, InterviewInfo};
use crate::api;

#[component]
pub fn Interviews() -> Element {
    let mut list = use_signal(|| None::<Vec<InterviewInfo>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut view = use_signal(|| "list".to_string());

    use_future(move || {
        let mut list = list;
        let mut error = error;
        let mut loading = loading;
        async move {
            loading.set(true);
            match api::get_json::<Vec<InterviewInfo>>("/interviews").await {
                Ok(v) => {
                    list.set(Some(v));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        }
    });

    let list_val = list.read().clone().unwrap_or_default();
    let error_val = error.read().clone();
    let view_val = view.read().clone();
    let allowed = is_interviewer_or_admin();

    // Calendar: group theo ngày (YYYY-MM-DD) — giữ thứ tự API.
    let mut days: Vec<(String, Vec<InterviewInfo>)> = Vec::new();
    for iv in &list_val {
        let key = iv
            .scheduled_at
            .clone()
            .map(|s| s.chars().take(10).collect::<String>())
            .unwrap_or_default();
        if let Some((_, items)) = days.iter_mut().find(|(d, _)| *d == key) {
            items.push(iv.clone());
        } else {
            days.push((key, vec![iv.clone()]));
        }
    }

    rsx! {
        DashboardShell {
            div { style: "display:flex;justify-content:space-between;gap:12px;align-items:flex-end;flex-wrap:wrap;",
                div {
                    h1 { class: "page-title", "Lịch phỏng vấn" }
                    p { class: "page-subtitle", "Sắp xếp và quản lý các buổi phỏng vấn." }
                }
                div { style: "display:flex;gap:8px;",
                    button { class: if view_val == "list" { "btn btn-primary" } else { "btn btn-secondary" }, r#type: "button", onclick: move |_| view.set("list".to_string()), "Danh sách" }
                    button { class: if view_val == "calendar" { "btn btn-primary" } else { "btn btn-secondary" }, r#type: "button", onclick: move |_| view.set("calendar".to_string()), "Lịch biểu" }
                }
            }
            if !allowed {
                div { class: "card", style: "max-width:none;margin-top:16px;", div { class: "hint", "Cần quyền INTERVIEWER/HR/Admin." } }
            } else {
                if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
                if let Some(e) = error_val { div { class: "error", "{e}" } }
                if list_val.is_empty() && !loading() {
                    div { class: "empty-state", style: "margin-top:16px;",
                        div { class: "empty-state-title", "Chưa có lịch phỏng vấn nào" }
                    }
                } else if view_val == "list" {
                    div { style: "margin-top:16px;display:flex;flex-direction:column;gap:10px;",
                        for it in list_val {
                            {
                                let id = it.id.clone();
                                let candidate = it.application.as_ref().and_then(|a| a.candidate.as_ref()).and_then(|c| c.full_name.clone()).unwrap_or_else(|| "Ứng viên".to_string());
                                let job = it.application.as_ref().and_then(|a| a.job.as_ref()).and_then(|j| j.title.clone()).unwrap_or_default();
                                let when = fmt_datetime(it.scheduled_at.clone());
                                let st = it.status.clone().unwrap_or_default();
                                let badge = if st == "COMPLETED" { "badge badge-success" } else if st == "CANCELLED" { "badge badge-danger" } else { "badge badge-info" };
                                let interviewers = it.assignments.as_ref().map(|asg| asg.iter().filter_map(|a| a.user.as_ref().and_then(|u| u.email.clone())).collect::<Vec<_>>().join(", ")).unwrap_or_default();
                                let link = it.meeting_link.clone().unwrap_or_default();
                                let interviewer_label = if interviewers.is_empty() { "Chưa phân công".to_string() } else { interviewers };
                                rsx! {
                                    div { key: "{id}", class: "card", style: "max-width:none;",
                                        div { style: "display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap;",
                                            div {
                                                div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;",
                                                    span { style: "font-size:16px;font-weight:900;", "{candidate}" }
                                                    span { class: badge, "{st}" }
                                                }
                                                div { class: "hint", "{job} · {it.title.clone().unwrap_or_default()}" }
                                                div { class: "hint", "Thời gian: {when} · {it.format.clone().unwrap_or_default()}" }
                                                div { class: "hint", "Phỏng vấn bởi: {interviewer_label}" }
                                            }
                                            if !link.is_empty() {
                                                a { href: "{link}", target: "_blank", rel: "noopener", class: "btn btn-primary", "Vào phòng họp →" }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                } else {
                    div { style: "margin-top:16px;display:flex;flex-direction:column;gap:14px;",
                        for (day, items) in days {
                            div { key: "{day}", class: "card", style: "max-width:none;",
                                div { class: "label", "Ngày {fmt_date(Some(day.clone()))}" }
                                for it in items {
                                    {
                                        let id = it.id.clone();
                                        let candidate = it.application.as_ref().and_then(|a| a.candidate.as_ref()).and_then(|c| c.full_name.clone()).unwrap_or_else(|| "Ứng viên".to_string());
                                        let when = fmt_datetime(it.scheduled_at.clone());
                                        let st = it.status.clone().unwrap_or_default();
                                        let link = it.meeting_link.clone().unwrap_or_default();
                                        rsx! {
                                            div { key: "{id}", style: "display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);align-items:center;flex-wrap:wrap;",
                                                div {
                                                    div { style: "font-weight:700;", "{candidate}" }
                                                    div { class: "hint", "{it.title.clone().unwrap_or_default()} · {when}" }
                                                }
                                                div { style: "display:flex;gap:8px;align-items:center;",
                                                    span { class: "badge badge-info", "{st}" }
                                                    if !link.is_empty() {
                                                        a { href: "{link}", target: "_blank", rel: "noopener", class: "btn btn-ghost", "Họp →" }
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
            }
        }
    }
}
