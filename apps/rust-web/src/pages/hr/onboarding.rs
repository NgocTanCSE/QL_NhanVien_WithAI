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

use super::helpers::iso_datetime;
use crate::api;
use crate::components::toast::{toast_err, toast_ok};
use crate::components::ui::{BtnVariant, Button, Select, Table};
use crate::pages::dashboard::{is_hr_admin, DashboardShell};

#[component]
pub fn HrOnboarding() -> Element {
    let mut rows = use_signal(|| None::<Vec<Value>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);
    let mut user_id = use_signal(String::new);
    let mut employees = use_signal(|| None::<Vec<Value>>);

    use_future(move || {
        let mut employees = employees;
        async move {
            if let Ok(v) = api::get_json::<Vec<Value>>("/employees/admin/all").await {
                employees.set(Some(v));
            }
        }
    });

    use_effect(move || {
        let mut rows = rows;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        spawn(async move {
            loading.set(true);
            match api::get_json::<Vec<Value>>("/employees/all-onboarding").await {
                Ok(list) => {
                    rows.set(Some(list));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    });

    let setup = move |_| {
        let id = user_id.read().clone();
        if id.trim().is_empty() {
            toast_err("Nhập user id");
            return;
        }
        spawn(async move {
            match api::post_json::<Value>(&format!("/employees/{id}/setup-onboarding"), &json!({}))
                .await
            {
                Ok(_) => {
                    toast_ok("Đã tạo onboarding");
                    user_id.set(String::new());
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
            h1 { class: "page-title", "Onboarding" }
            p { class: "page-subtitle", "Tiến độ hội nhập của nhân viên." }
            if !is_hr_admin() {
                div { class: "card", style: "max-width:none;margin-top:16px;", div { class: "hint", "Cần quyền HR/Admin." } }
            } else {
                div { style: "display:flex; gap:10px; margin-top:14px; align-items:flex-end;flex-wrap:wrap;",
                    div { style: "flex:1;min-width:260px;",
                        Select {
                            label: Some("Nhân viên".to_string()),
                            value: "{user_id}",
                            options: {
                                let mut opts = vec![("".to_string(), "Chọn nhân viên".to_string())];
                                if let Some(list) = employees.read().as_ref() {
                                    for e in list {
                                        let id = e.get("user_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                        let name = e.get("full_name").and_then(|v| v.as_str()).filter(|s| !s.is_empty()).or_else(|| e.get("email").and_then(|v| v.as_str())).unwrap_or("").to_string();
                                        if !id.is_empty() { opts.push((id, name)); }
                                    }
                                }
                                opts
                            },
                            onchange: move |e: FormEvent| user_id.set(e.value()),
                        }
                    }
                    Button { variant: BtnVariant::Primary, onclick: setup, "Tạo 4 task onboarding" }
                }
                if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
                if let Some(e) = error_val { div { class: "error", "{e}" } }
                div { style: "margin-top:14px;",
                    Table {
                        thead { tr { th { "Nhân viên" } th { "Task" } th { "Hoàn thành" } th { "Ngày" } } }
                        tbody {
                            if rows_val.is_empty() { tr { td { colspan: "4", class: "hint", style: "text-align:center;padding:30px;", "Chưa có task" } } }
                            for r in rows_val {
                                {
                                    let name = r.get("full_name").and_then(|v| v.as_str()).or_else(|| r.get("email").and_then(|v| v.as_str())).unwrap_or("").to_string();
                                    let title = r.get("title").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let done = r.get("is_completed").and_then(|v| v.as_bool()).unwrap_or(false);
                                    let date = iso_datetime(r.get("created_at").and_then(|v| v.as_str()).map(str::to_string));
                                    rsx! { tr {
                                        td { "{name}" }
                                        td { "{title}" }
                                        td { if done { span { class: "badge badge-success", "Đã xong" } } else { span { class: "badge badge-warning", "Chưa" } } }
                                        td { class: "hint", "{date}" }
                                    } }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
