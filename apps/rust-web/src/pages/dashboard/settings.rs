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

//! Settings — port dashboard/settings/page.tsx:
//! tab Hồ sơ (employees/profile), Thông báo (notifications/preferences),
//! Bảo mật (đổi mật khẩu), Admin (lối tắt quản trị).

use dioxus::prelude::*;
use serde_json::{json, Value};

use super::DashboardShell;
use crate::api;
use crate::auth;
use crate::components::toast::{toast_err, toast_ok};
use crate::components::ui::{Input, Textarea};
use crate::router::Route;

fn text<'a>(v: &'a Value, camel: &str, snake: &str) -> &'a str {
    v.get(camel)
        .or_else(|| v.get(snake))
        .and_then(|x| x.as_str())
        .unwrap_or("")
}

fn is_admin() -> bool {
    auth::load_user()
        .as_ref()
        .and_then(|u| u.get("role").and_then(|r| r.as_str()).map(str::to_string))
        .as_deref()
        == Some("ADMIN")
}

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

    let mut tab = use_signal(|| "profile".to_string());
    let mut profile = use_signal(|| None::<Value>);
    let mut prefs = use_signal(|| None::<Value>);
    let mut loading = use_signal(|| true);
    let mut error = use_signal(|| None::<String>);
    let mut reload = use_signal(|| 0);

    let mut full_name = use_signal(String::new);
    let mut address = use_signal(String::new);
    let mut notes = use_signal(String::new);
    let mut saving = use_signal(|| false);
    let mut email_enabled = use_signal(|| true);
    let mut push_enabled = use_signal(|| false);
    let mut prefs_saving = use_signal(|| false);

    let mut old_password = use_signal(String::new);
    let mut new_password = use_signal(String::new);
    let mut confirm = use_signal(String::new);
    let mut pwd_loading = use_signal(|| false);

    use_effect(move || {
        let mut profile = profile;
        let mut prefs = prefs;
        let mut loading = loading;
        let mut error = error;
        let mut full_name = full_name;
        let mut address = address;
        let mut notes = notes;
        let mut email_enabled = email_enabled;
        let mut push_enabled = push_enabled;
        let _ = reload();
        spawn(async move {
            loading.set(true);
            match api::get_json::<Value>("/employees/profile").await {
                Ok(p) => {
                    full_name.set(text(&p, "fullName", "full_name").to_string());
                    address.set(text(&p, "address", "address").to_string());
                    notes.set(text(&p, "notes", "notes").to_string());
                    profile.set(Some(p));
                    error.set(None);
                }
                Err(e) => {
                    // Admin/HR có thể chưa có employee profile — không chặn trang.
                    profile.set(None);
                    error.set(Some(e.message));
                }
            }
            match api::get_json::<Value>("/notifications/preferences").await {
                Ok(p) => {
                    email_enabled.set(
                        p.get("emailEnabled")
                            .or_else(|| p.get("email_enabled"))
                            .and_then(|v| v.as_bool())
                            .unwrap_or(true),
                    );
                    push_enabled.set(
                        p.get("pushEnabled")
                            .or_else(|| p.get("push_enabled"))
                            .and_then(|v| v.as_bool())
                            .unwrap_or(false),
                    );
                    prefs.set(Some(p));
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    });

    let save_profile = move |_| {
        let body = json!({
            "fullName": full_name.read().clone(),
            "address": address.read().clone(),
            "notes": notes.read().clone(),
        });
        saving.set(true);
        spawn(async move {
            match api::put_json::<Value>("/employees/profile", &body).await {
                Ok(_) => {
                    toast_ok("Đã lưu hồ sơ");
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
            saving.set(false);
        });
    };

    let toggle_email = move |_| {
        let next = !email_enabled();
        email_enabled.set(next);
        prefs_saving.set(true);
        spawn(async move {
            match api::put_json::<Value>(
                "/notifications/preferences",
                &json!({ "emailEnabled": next }),
            )
            .await
            {
                Ok(p) => {
                    prefs.set(Some(p));
                    toast_ok("Đã cập nhật thông báo email");
                }
                Err(e) => {
                    email_enabled.set(!next);
                    toast_err(e.message);
                }
            }
            prefs_saving.set(false);
        });
    };

    let toggle_push = move |_| {
        let next = !push_enabled();
        push_enabled.set(next);
        prefs_saving.set(true);
        spawn(async move {
            match api::put_json::<Value>(
                "/notifications/preferences",
                &json!({ "pushEnabled": next }),
            )
            .await
            {
                Ok(p) => {
                    prefs.set(Some(p));
                    toast_ok("Đã cập nhật thông báo push");
                }
                Err(e) => {
                    push_enabled.set(!next);
                    toast_err(e.message);
                }
            }
            prefs_saving.set(false);
        });
    };

    let submit_pwd = move |_| {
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
        pwd_loading.set(true);
        spawn(async move {
            match api::post_json::<serde_json::Value>(
                "/auth/change-password",
                &json!({ "oldPassword": old, "newPassword": new }),
            )
            .await
            {
                Ok(_) => {
                    toast_ok("Đổi mật khẩu thành công");
                    old_password.set(String::new());
                    new_password.set(String::new());
                    confirm.set(String::new());
                }
                Err(e) => toast_err(e.message),
            }
            pwd_loading.set(false);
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

    let profile_val = profile.read().clone();
    let prefs_val = prefs.read().clone();
    let tab_val = tab.read().clone();
    let admin = is_admin();

    let tab_btn = |key: &'static str, label: &'static str, active: bool| {
        let bg = if active {
            "var(--accent)"
        } else {
            "transparent"
        };
        let fg = if active { "#0b0b0c" } else { "var(--muted)" };
        rsx! { button {
            class: "btn", r#type: "button",
            style: "height:34px;padding:0 14px;border:1px solid var(--line);background:{bg};color:{fg};",
            onclick: move |_| tab.set(key.to_string()),
            "{label}"
        } }
    };

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Cài đặt" }
            p { class: "page-subtitle", "Tài khoản, hồ sơ và thông báo." }
            if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            div { style: "display:flex;gap:8px;flex-wrap:wrap;margin-top:16px;",
                {tab_btn("profile", "Hồ sơ", tab_val == "profile")}
                {tab_btn("notifications", "Thông báo", tab_val == "notifications")}
                {tab_btn("security", "Bảo mật", tab_val == "security")}
                if admin { {tab_btn("admin", "Admin", tab_val == "admin")} }
            }

            if tab_val == "profile" {
                div { class: "card", style: "max-width:none;margin-top:14px;",
                    div { class: "card-title", style: "font-size:16px;", "Thông tin cá nhân" }
                    div { class: "hint", "Email: {email} · Vai trò: {role}" }
                    if profile_val.is_none() {
                        div { class: "hint", "Tài khoản này chưa có hồ sơ nhân viên; chỉ lưu được họ tên/địa chỉ/ghi chú nếu hồ sơ tồn tại." }
                    }
                    if let Some(p) = profile_val {
                        div { class: "hint", "Mã NV: {text(&p, \"employeeCode\", \"employee_code\")} · Phòng ban: {text(&p, \"department\", \"department\")}" }
                        div { class: "hint", "Chức vụ: {text(&p, \"position\", \"position\")}" }
                    }
                    div { style: "display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;",
                        Input { label: Some("Họ tên".to_string()), value: "{full_name}", onchange: move |e: FormEvent| full_name.set(e.value()) }
                        div { class: "field",
                            span { class: "label", "Email" }
                            input { class: "input", value: "{email}", disabled: true }
                        }
                    }
                    Textarea { label: Some("Địa chỉ".to_string()), value: "{address}", placeholder: "Địa chỉ liên hệ".to_string(), onchange: move |e: FormEvent| address.set(e.value()) }
                    Textarea { label: Some("Giới thiệu".to_string()), value: "{notes}", placeholder: "Mô tả ngắn...".to_string(), onchange: move |e: FormEvent| notes.set(e.value()) }
                    button { class: "btn btn-primary", style: "margin-top:12px;", disabled: saving(), onclick: save_profile, "Lưu hồ sơ" }
                    button { class: "btn btn-secondary", style: "margin-top:12px;margin-left:8px;", onclick: logout, "Đăng xuất" }
                }
            }

            if tab_val == "notifications" {
                div { class: "card", style: "max-width:none;margin-top:14px;",
                    div { class: "card-title", style: "font-size:16px;", "Cài đặt thông báo" }
                    div { style: "margin-top:8px;display:flex;flex-direction:column;gap:10px;",
                        label { style: "display:flex;align-items:center;gap:10px;",
                            input { r#type: "checkbox", checked: email_enabled(), onchange: toggle_email, disabled: prefs_saving() }
                            span { "Thông báo qua email" }
                        }
                        label { style: "display:flex;align-items:center;gap:10px;",
                            input { r#type: "checkbox", checked: push_enabled(), onchange: toggle_push, disabled: prefs_saving() }
                            span { "Thông báo push" }
                        }
                    }
                    if prefs_val.is_none() { div { class: "hint", "Chưa tải được tuỳ chọn thông báo." } }
                }
            }

            if tab_val == "security" {
                div { class: "card", style: "max-width:none;margin-top:14px;",
                    div { class: "card-title", style: "font-size:16px;", "Đổi mật khẩu" }
                    Input { label: Some("Mật khẩu hiện tại".to_string()), r#type: "password".to_string(), value: "{old_password}", onchange: move |e: FormEvent| old_password.set(e.value()) }
                    Input { label: Some("Mật khẩu mới".to_string()), r#type: "password".to_string(), value: "{new_password}", onchange: move |e: FormEvent| new_password.set(e.value()) }
                    Input { label: Some("Xác nhận mật khẩu mới".to_string()), r#type: "password".to_string(), value: "{confirm}", onchange: move |e: FormEvent| confirm.set(e.value()) }
                    button { class: "btn btn-primary", style: "margin-top:12px;", disabled: pwd_loading(), onclick: submit_pwd, "Đổi mật khẩu" }
                }
            }

            if tab_val == "admin" && admin {
                div { class: "card", style: "max-width:none;margin-top:14px;",
                    div { class: "card-title", style: "font-size:16px;", "Quản trị hệ thống" }
                    div { style: "display:flex;flex-direction:column;gap:8px;margin-top:8px;",
                        Link { to: Route::Users {}, class: "btn btn-secondary", "Quản lý người dùng" }
                        Link { to: Route::AdminPosts {}, class: "btn btn-secondary", "Quản lý bài viết" }
                        Link { to: Route::AdminLogs {}, class: "btn btn-secondary", "Audit log" }
                        Link { to: Route::Admin {}, class: "btn btn-secondary", "Trang quản trị" }
                    }
                }
            }
        }
    }
}
