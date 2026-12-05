use dioxus::prelude::*;

use super::{fmt_date, DashboardShell};
use crate::api;
use crate::auth;
use crate::router::Route;
use crate::types::PortalApplication;

#[component]
pub fn MyApplications() -> Element {
    let user = auth::load_user();
    let email = user
        .as_ref()
        .and_then(|u| u.get("email"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();

    let mut apps = use_signal(|| None::<Vec<PortalApplication>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);

    let email_fetch = email.clone();
    use_future(move || {
        let email = email_fetch.clone();
        let mut apps = apps;
        let mut error = error;
        let mut loading = loading;
        async move {
            if email.is_empty() {
                loading.set(false);
                return;
            }
            let encoded = encode(&email);
            match api::get_json::<serde_json::Value>(&format!(
                "/candidates/applications-by-email?email={encoded}"
            ))
            .await
            {
                Ok(v) => {
                    let items = v
                        .as_array()
                        .cloned()
                        .or_else(|| v.get("items").and_then(|i| i.as_array()).cloned())
                        .unwrap_or_default();
                    let parsed: Vec<PortalApplication> = items
                        .into_iter()
                        .filter_map(|x| serde_json::from_value(x).ok())
                        .collect();
                    apps.set(Some(parsed));
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        }
    });

    let apps_val = apps.read().clone().unwrap_or_default();
    let apps_empty = apps_val.is_empty();
    let error_val = error.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Đơn ứng tuyển của tôi" }
            p { class: "page-subtitle", if email.is_empty() { "Đăng nhập bằng tài khoản ứng viên để xem." } else { "Theo dõi trạng thái các đơn đã nộp." } }
            if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            if let Some(e) = error_val { div { class: "error", "{e}" } }
            if email.is_empty() {
                div { class: "empty-state", style: "margin-top:16px;",
                    div { class: "empty-state-title", "Chưa đăng nhập" }
                    div { class: "empty-state-sub", Link { to: Route::Login {}, "Đi tới đăng nhập" } }
                }
            } else {
                div { style: "margin-top:16px;",
                    for app in apps_val {
                        div { class: "card", style: "max-width:none; margin-bottom:10px;",
                            div { style: "display:flex; justify-content:space-between; gap:10px;",
                                div { style: "font-weight:800;", "{app.job.as_ref().and_then(|j| j.title.clone()).unwrap_or_default()}" }
                                span { class: "badge badge-info", "{app.status.clone().unwrap_or_default()}" }
                            }
                            div { class: "hint", "Phòng ban: {app.job.as_ref().and_then(|j| j.department.clone()).unwrap_or_default()}" }
                        }
                    }
                    if apps_empty { div { class: "empty-state", div { class: "empty-state-title", "Chưa có đơn nào" } } }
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
