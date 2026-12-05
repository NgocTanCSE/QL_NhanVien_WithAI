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

    let rows_val = rows.read().clone().unwrap_or_default();
    let error_val = error.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Quản lý người dùng" }
            p { class: "page-subtitle", "Tài khoản hệ thống, vai trò và trạng thái hoạt động." }
            div { class: "card", style: "max-width:none; margin-top:16px;",
                div { class: "card-title", style: "font-size:16px;", "Tạo người dùng" }
                div { style: "display:grid; grid-template-columns:1.4fr 1fr 1fr 140px; gap:10px;",
                    Input { label: Some("Email".to_string()), r#type: "email".to_string(), value: "{email}", onchange: move |e: FormEvent| email.set(e.value()) }
                    Input { label: Some("Họ tên".to_string()), value: "{full_name}", onchange: move |e: FormEvent| full_name.set(e.value()) }
                    Input { label: Some("Mật khẩu".to_string()), placeholder: "Mặc định Welcome@123".to_string(), r#type: "password".to_string(), value: "{password}", onchange: move |e: FormEvent| password.set(e.value()) }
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
        }
    }
}
