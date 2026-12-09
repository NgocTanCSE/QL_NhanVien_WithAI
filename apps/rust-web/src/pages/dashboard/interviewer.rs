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

//! Interviewer — port dashboard/interviewer/page.tsx:
//! lịch sắp tới (kèm CV + phòng họp) và thống kê buổi đã hoàn thành.

use dioxus::prelude::*;

use super::{fmt_datetime, is_interviewer_or_admin, DashboardShell, InterviewInfo};
use crate::api;

#[component]
pub fn Interviewer() -> Element {
    let mut list = use_signal(|| None::<Vec<InterviewInfo>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);

    use_future(move || {
        let mut list = list;
        let mut error = error;
        let mut loading = loading;
        async move {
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
    let scheduled: Vec<InterviewInfo> = list_val
        .iter()
        .filter(|iv| iv.status.as_deref() == Some("SCHEDULED"))
        .cloned()
        .collect();
    let completed_count = list_val
        .iter()
        .filter(|iv| iv.status.as_deref() == Some("COMPLETED"))
        .count();
    let scheduled_count = scheduled.len();
    let allowed = is_interviewer_or_admin();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Lịch của tôi" }
            p { class: "page-subtitle", "Quản lý lịch phỏng vấn và đánh giá ứng viên." }
            if !allowed {
                div { class: "card", style: "max-width:none;margin-top:16px;", div { class: "hint", "Cần quyền INTERVIEWER/HR/Admin." } }
            } else {
                if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
                if let Some(e) = error_val { div { class: "error", "{e}" } }
                div { class: "appdetail-grid", style: "gap:16px;margin-top:16px;",
                    div {
                        div { class: "card-title", style: "font-size:16px;margin-bottom:8px;", "Lịch phỏng vấn sắp tới ({scheduled_count})" }
                        if scheduled.is_empty() {
                            div { class: "empty-state",
                                div { class: "empty-state-title", "Không có lịch phỏng vấn sắp tới" }
                            }
                        }
                        for it in scheduled {
                            {
                                let id = it.id.clone();
                                let candidate = it.application.as_ref().and_then(|a| a.candidate.as_ref()).and_then(|c| c.full_name.clone()).unwrap_or_else(|| "Ứng viên".to_string());
                                let job = it.application.as_ref().and_then(|a| a.job.as_ref()).and_then(|j| j.title.clone()).unwrap_or_default();
                                let cv = it.application.as_ref().and_then(|a| a.candidate.as_ref()).and_then(|c| c.cv_url.clone()).unwrap_or_default();
                                let link = it.meeting_link.clone().unwrap_or_default();
                                let when = fmt_datetime(it.scheduled_at.clone());
                                rsx! {
                                    div { key: "{id}", class: "card", style: "max-width:none;margin-bottom:10px;",
                                        div { style: "display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap;",
                                            div {
                                                div { style: "font-weight:900;font-size:16px;", "{candidate}" }
                                                div { class: "hint", "{job} · {it.title.clone().unwrap_or_default()}" }
                                                div { class: "hint", "{when} · {it.format.clone().unwrap_or_default()}" }
                                            }
                                            div { style: "display:flex;gap:8px;flex-wrap:wrap;",
                                                if !cv.is_empty() {
                                                    a { href: "{cv}", target: "_blank", rel: "noopener", class: "btn btn-secondary", "Xem CV" }
                                                }
                                                if !link.is_empty() {
                                                    a { href: "{link}", target: "_blank", rel: "noopener", class: "btn btn-primary", "Vào họp →" }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    div {
                        div { class: "card", style: "max-width:none;",
                            div { class: "label", "Thống kê của bạn" }
                            div { style: "font-size:44px;font-weight:900;color:var(--accent);margin-top:6px;", "{completed_count}" }
                            div { class: "hint", "Tổng phỏng vấn đã hoàn thành" }
                            div { style: "margin-top:14px;display:flex;justify-content:space-between;",
                                span { "Sắp tới" }
                                span { style: "font-weight:800;", "{scheduled_count} buổi" }
                            }
                        }
                        div { class: "card", style: "max-width:none;margin-top:12px;",
                            div { class: "hint", "Sau khi phỏng vấn xong, vào mục Đánh giá để hoàn thiện scorecard." }
                            div { style: "margin-top:8px;",
                                Link { to: crate::router::Route::Evaluations {}, class: "btn btn-primary", "Viết đánh giá →" }
                            }
                        }
                    }
                }
            }
        }
    }
}
