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

//! Portal status — port đầy đủ portal/status/page.tsx:
//! tra cứu theo email, timeline tiến độ ứng tuyển, trạng thái xác thực + CV.

use dioxus::prelude::*;
use serde_json::Value;

use crate::api;
use crate::components::layout::PublicLayout;
use crate::components::ui::{BtnVariant, Button, Input};

const STEPS: [(&str, &str, &str); 6] = [
    (
        "NEW",
        "Hồ sơ mới",
        "Hệ thống đã nhận hồ sơ và đang chờ HR xem xét.",
    ),
    (
        "SCREENING",
        "Sàng lọc CV",
        "HR đang đánh giá mức độ phù hợp của CV.",
    ),
    (
        "REVIEWING",
        "Đang xem xét",
        "Hồ sơ đang được đội tuyển dụng đánh giá chi tiết.",
    ),
    (
        "INTERVIEW",
        "Phỏng vấn",
        "Bạn đã được mời phỏng vấn. Vui lòng kiểm tra email.",
    ),
    (
        "OFFER",
        "Mời nhận việc",
        "Bạn đã nhận được thư mời làm việc.",
    ),
    (
        "HIRED",
        "Đã tuyển dụng",
        "Chúc mừng! Bạn đã chính thức gia nhập công ty.",
    ),
];

fn status_label(s: &str) -> &'static str {
    match s {
        "NEW" => "Hồ sơ mới",
        "SCREENING" => "Sàng lọc CV",
        "REVIEWING" => "Đang xem xét",
        "INTERVIEW" | "INTERVIEWING" => "Phỏng vấn",
        "OFFER" => "Mời nhận việc",
        "HIRED" | "ACCEPTED" => "Đã tuyển dụng",
        "REJECTED" => "Không đạt",
        _ => "Đang xử lý",
    }
}

#[component]
pub fn PortalStatus() -> Element {
    let mut email = use_signal(String::new);
    let mut status = use_signal(|| None::<Value>);
    let mut apps = use_signal(|| None::<Vec<Value>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| false);

    let submit = move |_| {
        let email_v = email.read().clone();
        if email_v.trim().is_empty() {
            error.set(Some("Vui lòng nhập email".into()));
            return;
        }
        loading.set(true);
        error.set(None);
        status.set(None);
        apps.set(None);
        spawn(async move {
            let encoded = encode(&email_v);
            match api::get_json::<Value>(&format!("/candidates/check-status?email={encoded}")).await
            {
                Ok(v) => status.set(Some(v)),
                Err(e) => error.set(Some(e.message)),
            }
            match api::get_json::<Value>(&format!(
                "/candidates/applications-by-email?email={encoded}"
            ))
            .await
            {
                Ok(v) => {
                    let list = v
                        .as_array()
                        .cloned()
                        .or_else(|| v.get("items").and_then(|i| i.as_array()).cloned())
                        .or_else(|| v.get("data").and_then(|i| i.as_array()).cloned())
                        .unwrap_or_default();
                    apps.set(Some(list));
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    };

    let status_val = status.read().clone();
    let apps_val = apps.read().clone();
    let error_val = error.read().clone();

    rsx! {
        PublicLayout {
            div { class: "container",
                h1 { class: "page-title", "Tra cứu trạng thái ứng tuyển" }
                p { class: "page-subtitle", "Nhập email đã dùng khi nộp hồ sơ." }
                div { class: "card", style: "max-width:none;margin-top:16px;",
                    Input {
                        label: Some("Email".to_string()),
                        r#type: "email".to_string(),
                        value: "{email}",
                        placeholder: "ban@example.com",
                        onchange: move |e: FormEvent| email.set(e.value()),
                    }
                    div { class: "form-actions",
                        Button { variant: BtnVariant::Primary, disabled: loading(), onclick: submit,
                            if loading() {
                                span { class: "spinner spinner-sm", aria_hidden: "true" }
                                "Đang tra cứu..."
                            } else {
                                "Tra cứu"
                            }
                        }
                    }
                    if loading() {
                        div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tra cứu..." } }
                    }
                    if let Some(e) = error_val { div { class: "error", "{e}" } }
                    if let Some(s) = status_val {
                        div { class: "hint",
                            "Email: "
                            if s.get("isVerified").and_then(|v| v.as_bool()) == Some(true) {
                                span { class: "badge badge-success", "Đã xác thực" }
                            } else {
                                span { class: "badge badge-warning", "Chưa xác thực" }
                            }
                        }
                    }
                }
                if let Some(list) = apps_val {
                    if list.is_empty() {
                        div { class: "empty-state", style: "margin-top:16px;",
                            div { class: "empty-state-title", "Chưa có đơn ứng tuyển" }
                            div { class: "empty-state-sub", "Hãy ứng tuyển một vị trí đang mở." }
                        }
                    } else {
                        div { style: "margin-top:16px;display:flex;flex-direction:column;gap:14px;",
                            for app in list {
                                {
                                    let st = app.get("status").and_then(|s| s.as_str()).unwrap_or("NEW").to_string();
                                    let normalized = if st == "INTERVIEWING" { "INTERVIEW" } else if st == "ACCEPTED" { "HIRED" } else { st.as_str() };
                                    let rejected = st == "REJECTED";
                                    let idx = if rejected { STEPS.len() } else { STEPS.iter().position(|(k, _, _)| *k == normalized).unwrap_or(0) };
                                    let title = app.pointer("/job/title").and_then(|t| t.as_str()).unwrap_or("Vị trí tuyển dụng").to_string();
                                    let dept = app.pointer("/job/department").and_then(|t| t.as_str()).unwrap_or("").to_string();
                                    let candidate = app.pointer("/candidate/fullName").and_then(|t| t.as_str()).unwrap_or("").to_string();
                                    let cv = app.pointer("/candidate/cvUrl").and_then(|t| t.as_str()).unwrap_or("").to_string();
                                    let badge = if st == "HIRED" || st == "ACCEPTED" { "badge badge-success" } else if st == "REJECTED" { "badge badge-danger" } else { "badge badge-info" };
                                    let app_id = app.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    rsx! {
                                        div { key: "{app_id}", class: "card", style: "max-width:none;",
                                            div { style: "display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap;",
                                                div {
                                                    div { style: "font-size:20px;font-weight:900;", "{title}" }
                                                    div { class: "hint", "{dept} · {candidate}" }
                                                }
                                                span { class: "{badge}", "{status_label(&st)}" }
                                            }
                                            div { style: "margin-top:16px;display:flex;flex-direction:column;gap:0;",
                                                for (i, (_, step_title, step_desc)) in STEPS.iter().enumerate() {
                                                    {
                                                        let done = i < idx;
                                                        let current = i == idx;
                                                        let dot = if done { "var(--accent)" } else if current { "var(--fg)" } else { "var(--line-strong)" };
                                                        let text_color = if i > idx { "var(--muted)" } else { "var(--fg)" };
                                                        rsx! {
                                                            div { style: "display:flex;gap:12px;",
                                                                div { style: "display:flex;flex-direction:column;align-items:center;",
                                                                    div { style: "width:14px;height:14px;border-radius:50%;background:{dot};border:2px solid {dot};margin-top:4px;" }
                                                                    if i + 1 < STEPS.len() {
                                                                        div { style: "width:2px;flex:1;min-height:26px;background:var(--line);" }
                                                                    }
                                                                }
                                                                div { style: "padding-bottom:16px;",
                                                                    div { style: "font-weight:800;color:{text_color};font-size:13px;",
                                                                        "{step_title}"
                                                                        if current { span { class: "badge badge-success", style: "margin-left:8px;", "Hiện tại" } }
                                                                        if done { span { class: "hint", style: "margin-left:8px;", "Hoàn thành" } }
                                                                    }
                                                                    div { class: "hint", "{step_desc}" }
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                            if !cv.is_empty() {
                                                a { href: "{cv}", target: "_blank", rel: "noopener", class: "btn btn-secondary", style: "margin-top:6px;", "Xem CV của bạn →" }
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

fn encode(s: &str) -> String {
    let mut out = String::new();
    for b in s.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(b as char)
            }
            b' ' => out.push_str("%20"),
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}
