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

//! My applications — port đầy đủ dashboard/my-applications/page.tsx:
//! GET /applications/my, offer detail + chấp nhận/từ chối, trạng thái tiếng Việt.

use std::collections::HashMap;

use dioxus::prelude::*;
use serde_json::{json, Value};

use super::{fmt_date, DashboardShell};
use crate::api;
use crate::auth;
use crate::components::toast::{toast_err, toast_ok};
use crate::router::Route;

fn status_label(s: &str) -> (&'static str, &'static str) {
    match s {
        "NEW" => ("Đã nộp hồ sơ", "badge badge-info"),
        "SCREENING" => ("Đang sàng lọc", "badge badge-info"),
        "REVIEWING" => ("Đang xem xét", "badge badge-warning"),
        "INTERVIEW" | "INTERVIEWING" => ("Đang phỏng vấn", "badge badge-warning"),
        "OFFER" => ("Đã gửi Offer", "badge badge-success"),
        "HIRED" | "ACCEPTED" => ("Được nhận việc", "badge badge-success"),
        "REJECTED" => ("Từ chối", "badge badge-danger"),
        _ => ("Đang xử lý", "badge badge-info"),
    }
}

#[component]
pub fn MyApplications() -> Element {
    let user = auth::load_user();
    let email = user
        .as_ref()
        .and_then(|u| u.get("email"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();

    let mut apps = use_signal(|| None::<Vec<Value>>);
    let mut offers = use_signal(HashMap::<String, Value>::new);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);
    let mut updating = use_signal(|| false);

    let email_fetch = email.clone();
    use_effect(move || {
        let email = email_fetch.clone();
        let mut apps = apps;
        let mut offers = offers;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        spawn(async move {
            if email.is_empty() {
                loading.set(false);
                return;
            }
            loading.set(true);
            match api::get_json::<Vec<Value>>("/applications/my").await {
                Ok(list) => {
                    let mut offer_map = HashMap::new();
                    for a in &list {
                        let st = a.get("status").and_then(|v| v.as_str()).unwrap_or("");
                        if matches!(st, "OFFER" | "HIRED" | "ACCEPTED") {
                            if let Some(id) = a.get("id").and_then(|v| v.as_str()) {
                                if let Ok(offer) =
                                    api::get_json::<Value>(&format!("/offers/{id}")).await
                                {
                                    offer_map.insert(id.to_string(), offer);
                                }
                            }
                        }
                    }
                    offers.set(offer_map);
                    apps.set(Some(list));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    });

    let update_offer: std::rc::Rc<dyn Fn(String, &'static str)> = {
        let mut reload = reload;
        let mut updating = updating;
        std::rc::Rc::new(move |app_id: String, status: &'static str| {
            let mut reload = reload;
            let mut updating = updating;
            updating.set(true);
            spawn(async move {
                match api::put_json::<Value>(
                    &format!("/offers/{app_id}/status"),
                    &json!({ "status": status }),
                )
                .await
                {
                    Ok(_) => {
                        toast_ok(if status == "ACCEPTED" {
                            "Đã chấp nhận Offer — chúc mừng bạn!"
                        } else {
                            "Đã từ chối Offer"
                        });
                        reload.set(reload() + 1);
                    }
                    Err(e) => toast_err(e.message),
                }
                updating.set(false);
            });
        })
    };

    let apps_val = apps.read().clone().unwrap_or_default();
    let offers_val = offers.read().clone();
    let apps_empty = apps_val.is_empty();
    let error_val = error.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Việc làm của tôi" }
            p { class: "page-subtitle", "Theo dõi tiến độ các vị trí bạn đã ứng tuyển." }
            if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            if let Some(e) = error_val { div { class: "error", "{e}" } }
            if email.is_empty() {
                div { class: "empty-state", style: "margin-top:16px;",
                    div { class: "empty-state-title", "Chưa đăng nhập" }
                    div { class: "empty-state-sub", Link { to: Route::Login {}, "Đi tới đăng nhập" } }
                }
            } else {
                div { style: "margin-top:16px;display:flex;flex-direction:column;gap:12px;",
                    for app in apps_val {
                        {
                            let app_id = app.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                            let st = app.get("status").and_then(|v| v.as_str()).unwrap_or("NEW").to_string();
                            let (label, badge) = status_label(&st);
                            let title = app.pointer("/job/title").and_then(|v| v.as_str()).unwrap_or("Vị trí").to_string();
                            let dept = app.pointer("/job/department").and_then(|v| v.as_str()).unwrap_or("").to_string();
                            let job_id = app.pointer("/job/id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                            let applied = fmt_date(app.get("appliedAt").and_then(|v| v.as_str()).map(str::to_string));
                            let offer = offers_val.get(&app_id).cloned();
                            let show_offer = matches!(st.as_str(), "OFFER" | "HIRED" | "ACCEPTED");
                            let id_acc = app_id.clone();
                            let id_rej = app_id.clone();
                            let f_acc = update_offer.clone();
                            let f_rej = update_offer.clone();
                            rsx! {
                                div { key: "{app_id}", class: "card", style: "max-width:none;",
                                    div { style: "display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap;",
                                        div {
                                            div { style: "font-size:18px;font-weight:900;", "{title}" }
                                            div { class: "hint", "{dept} · Nộp: {applied}" }
                                        }
                                        div { style: "display:flex;gap:8px;align-items:center;",
                                            span { class: badge, "{label}" }
                                            if !job_id.is_empty() {
                                                Link { to: Route::JobDetail { id: job_id.clone() }, class: "btn btn-ghost", "Xem tin →" }
                                            }
                                        }
                                    }
                                    if show_offer {
                                        if let Some(offer) = offer {
                                            {
                                                let salary = offer.get("salaryOffered").and_then(|v| v.as_f64()).unwrap_or(0.0);
                                                let benefits = offer.get("benefits").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                                let ost = offer.get("status").and_then(|v| v.as_str()).unwrap_or("PENDING").to_string();
                                                let badge = if ost == "ACCEPTED" { "badge badge-success" } else if ost == "REJECTED" { "badge badge-danger" } else { "badge badge-warning" };
                                                let olabel = match ost.as_str() { "ACCEPTED" => "Đã chấp nhận Offer", "REJECTED" => "Đã từ chối Offer", _ => "Chờ phản hồi" };
                                                rsx! {
                                                    div { style: "margin-top:14px;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--surface-2);",
                                                        div { class: "label", "Thư mời tuyển dụng" }
                                                        div { style: "font-size:24px;font-weight:900;", "{crate::types::format_vnd(salary)}" }
                                                        if !benefits.is_empty() { div { class: "hint", "{benefits}" } }
                                                        div { style: "margin-top:8px;", span { class: badge, "{olabel}" } }
                                                        if ost == "PENDING" {
                                                            div { style: "display:flex;gap:8px;margin-top:10px;",
                                                                button { class: "btn btn-primary", style: "flex:1;", disabled: updating(), onclick: move |_| f_acc(id_acc.clone(), "ACCEPTED"), "Chấp nhận" }
                                                                button { class: "btn btn-danger", style: "flex:1;", disabled: updating(), onclick: move |_| f_rej(id_rej.clone(), "REJECTED"), "Từ chối" }
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        } else {
                                            div { class: "hint", style: "margin-top:10px;", "Chưa có thư mời chi tiết cho đơn này." }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    if apps_empty {
                        div { class: "empty-state",
                            div { class: "empty-state-title", "Chưa có hồ sơ ứng tuyển" }
                            div { class: "empty-state-sub", "Khám phá các vị trí đang mở và gửi hồ sơ ngay." }
                            div { style: "margin-top:12px;", Link { to: Route::Jobs {}, class: "btn btn-primary", "Khám phá việc làm" } }
                        }
                    }
                }
            }
        }
    }
}
