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

use dioxus::prelude::*;
use serde_json::{json, Value};

use crate::api;
use crate::components::toast::{toast_err, toast_ok};
use crate::components::ui::{BtnVariant, Button, Input, Select, Table};
use crate::pages::dashboard::DashboardShell;

const ROLES: [(&str, &str); 4] = [
    ("ADMIN", "Admin"),
    ("HR", "HR"),
    ("INTERVIEWER", "Interviewer"),
    ("EMPLOYEE", "Employee"),
];

#[component]
pub fn Users() -> Element {
    let mut rows = use_signal(|| None::<Vec<Value>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);
    let mut email = use_signal(String::new);
    let mut password = use_signal(String::new);
    let mut full_name = use_signal(String::new);
    let mut role = use_signal(|| "EMPLOYEE".to_string());
    let mut candidates = use_signal(|| None::<Vec<Value>>);

    use_effect(move || {
        let mut rows = rows;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        spawn(async move {
            loading.set(true);
            match api::get_json::<Vec<Value>>("/users").await {
                Ok(list) => {
                    rows.set(Some(list));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            if let Ok(list) = api::get_json::<Vec<Value>>("/auth/candidates").await {
                candidates.set(Some(list));
            }
            loading.set(false);
        });
    });

    let create = move |_| {
        let email_v = email.read().clone();
        if email_v.trim().is_empty() {
            toast_err("Nhập email");
            return;
        }
        let body = json!({
            "email": email_v,
            "password": if password.read().is_empty() { Value::Null } else { Value::String(password.read().clone()) },
            "role": role.read().clone(),
            "fullName": if full_name.read().is_empty() { Value::Null } else { Value::String(full_name.read().clone()) },
        });
        spawn(async move {
            match api::post_json::<Value>("/users", &body).await {
                Ok(_) => {
                    toast_ok("Đã tạo người dùng");
                    email.set(String::new());
                    password.set(String::new());
                    full_name.set(String::new());
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let change_role = move |id: String, new_role: String| {
        spawn(async move {
            let body = json!({ "role": new_role });
            match api::put_json::<Value>(&format!("/users/{id}"), &body).await {
                Ok(_) => {
                    toast_ok("Đã đổi vai trò");
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let toggle_active = move |id: String, active: bool| {
        spawn(async move {
            let body = json!({ "isActive": !active });
            match api::put_json::<Value>(&format!("/users/{id}"), &body).await {
                Ok(_) => {
                    toast_ok("Đã cập nhật trạng thái");
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let remove = move |id: String| {
        spawn(async move {
            match api::delete_json::<Value>(&format!("/users/{id}")).await {
                Ok(_) => {
                    toast_ok("Đã xoá người dùng");
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let hire: std::rc::Rc<dyn Fn(String)> = {
        let mut candidates = candidates;
        std::rc::Rc::new(move |email: String| {
            let mut candidates = candidates;
            spawn(async move {
                match api::post_json::<Value>(
                    "/auth/register",
                    &json!({ "email": email, "role": "EMPLOYEE" }),
                )
                .await
                {
                    Ok(_) => {
                        toast_ok("Đã tạo tài khoản nhân viên");
                        if let Ok(list) = api::get_json::<Vec<Value>>("/auth/candidates").await {
                            candidates.set(Some(list));
                        }
                    }
                    Err(e) => toast_err(e.message),
                }
            });
        })
    };

    let rows_val = rows.read().clone().unwrap_or_default();
    let candidates_val = candidates.read().clone().unwrap_or_default();
    let error_val = error.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Quản lý người dùng" }
            p { class: "page-subtitle", "Tài khoản hệ thống, vai trò và trạng thái hoạt động." }
            div { class: "card", style: "max-width:none; margin-top:16px;",
                div { class: "card-title", style: "font-size:16px;", "Tạo người dùng" }
                div { class: "create-user-grid",
                    Input { label: Some("Email".to_string()), r#type: "email".to_string(), value: "{email}", onchange: move |e: FormEvent| email.set(e.value()) }
                    Input { label: Some("Họ tên".to_string()), value: "{full_name}", onchange: move |e: FormEvent| full_name.set(e.value()) }
                    Input { label: Some("Mật khẩu".to_string()), placeholder: "Tối thiểu 6 ký tự".to_string(), r#type: "password".to_string(), value: "{password}", onchange: move |e: FormEvent| password.set(e.value()) }
                    Select {
                        label: Some("Vai trò".to_string()),
                        value: "{role}",
                        options: ROLES.iter().map(|(v, l)| (v.to_string(), l.to_string())).collect(),
                        onchange: move |e: FormEvent| role.set(e.value()),
                    }
                }
                Button { variant: BtnVariant::Primary, onclick: create, "Tạo tài khoản" }
            }
            if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            if let Some(e) = error_val { div { class: "error", "{e}" } }
            div { style: "margin-top:16px;",
                Table {
                    thead { tr { th { "Email" } th { "Họ tên" } th { "Vai trò" } th { "Hoạt động" } th { "" } } }
                    tbody {
                        if rows_val.is_empty() { tr { td { colspan: "5", class: "hint", style: "text-align:center;padding:30px;", "Chưa có người dùng" } } }
                        for r in rows_val {
                            {
                                let id = r.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let email_v = r.get("email").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let name = r.get("full_name").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let role_v = r.get("role").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let active = r.get("is_active").and_then(|v| v.as_bool()).unwrap_or(false);
                                let id_role = id.clone();
                                let id_active = id.clone();
                                let id_del = id.clone();
                                rsx! { tr { key: "{id}",
                                    td { style: "font-weight:700;", "{email_v}" }
                                    td { "{name}" }
                                    td {
                                        select {
                                            class: "input", style: "height:30px; width:150px;",
                                            value: "{role_v}",
                                            onchange: move |e: FormEvent| change_role(id_role.clone(), e.value()),
                                            for (v, l) in ROLES {
                                                option { value: "{v}", selected: v == role_v, "{l}" }
                                            }
                                        }
                                    }
                                    td {
                                        button { class: "btn btn-secondary", r#type: "button", onclick: move |_| toggle_active(id_active.clone(), active),
                                            if active { "Đang hoạt động" } else { "Đã khoá" }
                                        }
                                    }
                                    td { button { class: "btn btn-danger", r#type: "button", onclick: move |_| remove(id_del.clone()), "Xoá" } }
                                } }
                            }
                        }
                    }
                }
            }
            div { class: "card", style: "max-width:none; margin-top:18px;",
                div { class: "card-title", style: "font-size:16px;", "Ứng viên từ Google" }
                div { class: "hint", "Tài khoản ứng viên đăng nhập bằng Google; có thể chuyển thành nhân viên." }
                div { style: "margin-top:10px;",
                    Table {
                        thead { tr { th { "Ứng viên" } th { "Email" } th { "Ngày tham gia" } th { style: "text-align:right;", "" } } }
                        tbody {
                            if candidates_val.is_empty() {
                                tr { td { colspan: "4", class: "hint", style: "text-align:center;padding:24px;", "Chưa có ứng viên Google" } }
                            }
                            for c in candidates_val {
                                {
                                    let email = c.get("email").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let name = c.get("full_name").and_then(|v| v.as_str()).filter(|s| !s.is_empty()).unwrap_or(&email).to_string();
                                    let created = super::helpers::iso_datetime(c.get("created_at").and_then(|v| v.as_str()).map(str::to_string));
                                    let initial = name.chars().next().unwrap_or('?').to_ascii_uppercase();
                                    let email_hire = email.clone();
                                    let hire = hire.clone();
                                    rsx! {
                                        tr { key: "{email}",
                                            td { div { style: "display:flex;align-items:center;gap:10px;",
                                                div { style: "width:32px;height:32px;border-radius:10px;background:var(--surface-2);display:flex;align-items:center;justify-content:center;font-weight:800;color:var(--muted);", "{initial}" }
                                                span { style: "font-weight:700;", "{name}" }
                                            } }
                                            td { "{email}" }
                                            td { class: "hint nowrap", "{created}" }
                                            td { style: "text-align:right;",
                                                button { class: "btn btn-secondary", r#type: "button", onclick: move |_| hire(email_hire.clone()), "Tuyển dụng" }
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
