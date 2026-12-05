use dioxus::prelude::*;
use serde_json::json;

use super::DashboardShell;
use crate::api;
use crate::auth;
use crate::components::toast::{toast_err, toast_ok};

#[component]
pub fn Settings() -> Element {
    let user = auth::load_user();
    let email = user
        .as_ref()
        .and_then(|u| u.get("email"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let role = user
        .as_ref()
        .and_then(|u| u.get("role"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();

    let mut old_password = use_signal(String::new);
    let mut new_password = use_signal(String::new);
    let mut confirm = use_signal(String::new);
    let mut loading = use_signal(|| false);

    let submit = move |_| {
        let old = old_password.read().clone();
        let new = new_password.read().clone();
        let cf = confirm.read().clone();
        if new.len() < 6 {
            toast_err("Mật khẩu mới phải có ít nhất 6 ký tự");
            return;
        }
        if new != cf {
            toast_err("Mật khẩu xác nhận không khớp");
            return;
        }
        loading.set(true);
        spawn(async move {
            let body = json!({ "oldPassword": old, "newPassword": new });
            match api::post_json::<serde_json::Value>("/auth/change-password", &body).await {
                Ok(_) => {
                    toast_ok("Đổi mật khẩu thành công");
                    old_password.set(String::new());
                    new_password.set(String::new());
                    confirm.set(String::new());
                }
                Err(e) => toast_err(e.message),
            }
            loading.set(false);
        });
    };

    let logout = move |_| {
        spawn(async move {
            let _ = api::post_json::<serde_json::Value>("/auth/logout", &json!({})).await;
            auth::clear_user();
            if let Some(win) = web_sys::window() {
                let _ = win.location().set_href("/login");
            }
        });
    };

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Cài đặt" }
            p { class: "page-subtitle", "Tài khoản và bảo mật." }
            div { class: "settings-grid", style: "display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-top:16px;",
                div { class: "card", style: "max-width:none;",
                    div { class: "card-title", style: "font-size:16px;", "Thông tin tài khoản" }
                    div { class: "hint", "Email: {email}" }
                    div { class: "hint", "Vai trò: {role}" }
                    div { style: "margin-top:14px;",
                        button { class: "btn btn-secondary", onclick: logout, "Đăng xuất" }
                    }
                }
                div { class: "card", style: "max-width:none;",
                    div { class: "card-title", style: "font-size:16px;", "Đổi mật khẩu" }
                    input { class: "input", style: "margin-top:10px;", r#type: "password", placeholder: "Mật khẩu hiện tại", value: "{old_password}", oninput: move |e| old_password.set(e.value()) }
                    input { class: "input", style: "margin-top:8px;", r#type: "password", placeholder: "Mật khẩu mới", value: "{new_password}", oninput: move |e| new_password.set(e.value()) }
                    input { class: "input", style: "margin-top:8px;", r#type: "password", placeholder: "Xác nhận mật khẩu", value: "{confirm}", oninput: move |e| confirm.set(e.value()) }
                    button { class: "btn btn-primary", style: "margin-top:12px;", disabled: loading(), onclick: submit, "Đổi mật khẩu" }
                }
            }
        }
    }
}
