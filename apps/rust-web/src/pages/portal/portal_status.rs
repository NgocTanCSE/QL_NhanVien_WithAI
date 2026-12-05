use dioxus::prelude::*;
use serde_json::Value;

use crate::api;
use crate::components::layout::PublicLayout;
use crate::components::ui::{BtnVariant, Button, Input};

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
                    Button { variant: BtnVariant::Primary, disabled: loading(), onclick: submit, "Tra cứu" }
                    if loading() {
                        div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tra cứu..." } }
                    }
                    if let Some(e) = error_val { div { class: "error", "{e}" } }
                    if let Some(s) = status_val {
                        div { class: "hint",
                            "Trạng thái xác thực email: "
                            if s.get("isVerified").and_then(|v| v.as_bool()) == Some(true) {
                                "Đã xác thực"
                            } else {
                                "Chưa xác thực"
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
                        div { style: "margin-top:16px;",
                            for app in list {
                                div { class: "card", style: "max-width:none;margin-top:10px;",
                                    div { class: "card-title", style: "font-size:15px;",
                                        "{app.get(\"job\").and_then(|j| j.get(\"title\")).and_then(|t| t.as_str()).unwrap_or(\"Vị trí\")}"
                                    }
                                    div { class: "hint",
                                        "Trạng thái: {app.get(\"status\").and_then(|s| s.as_str()).unwrap_or(\"NEW\")}"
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
