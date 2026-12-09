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
use crate::components::ui::Table;
use crate::pages::dashboard::DashboardShell;

#[component]
pub fn EmployeeOnboarding() -> Element {
    let mut rows = use_signal(|| None::<Vec<Value>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);

    use_effect(move || {
        let mut rows = rows;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        spawn(async move {
            loading.set(true);
            match api::get_json::<Vec<Value>>("/employees/onboarding").await {
                Ok(list) => {
                    rows.set(Some(list));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    });

    let toggle = move |id: String, done: bool| {
        spawn(async move {
            let body = json!({ "isCompleted": !done });
            match api::put_json::<Value>(&format!("/employees/onboarding/{id}"), &body).await {
                Ok(_) => {
                    toast_ok("Đã cập nhật");
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let rows_val = rows.read().clone().unwrap_or_default();
    let error_val = error.read().clone();
    let done_count = rows_val
        .iter()
        .filter(|r| r.get("is_completed").and_then(|v| v.as_bool()) == Some(true))
        .count();
    let total = rows_val.len();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Onboarding của tôi" }
            p { class: "page-subtitle", "Hoàn thành {done_count}/{total} nhiệm vụ." }
            if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            if let Some(e) = error_val { div { class: "error", "{e}" } }
            div { style: "margin-top:14px;",
                Table {
                    thead { tr { th { "Nhiệm vụ" } th { "Mô tả" } th { "Trạng thái" } th { "" } } }
                    tbody {
                        if rows_val.is_empty() { tr { td { colspan: "4", class: "hint", style: "text-align:center;padding:30px;", "Chưa có task onboarding" } } }
                        for r in rows_val {
                            {
                                let id = r.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let title = r.get("title").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let desc = r.get("description").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let done = r.get("is_completed").and_then(|v| v.as_bool()).unwrap_or(false);
                                let row_id = id.clone();
                                rsx! { tr { key: "{row_id}",
                                    td { style: "font-weight:700;", "{title}" }
                                    td { class: "hint", "{desc}" }
                                    td { if done { span { class: "badge badge-success", "Đã xong" } } else { span { class: "badge badge-warning", "Chưa" } } }
                                    td { button { class: "btn btn-secondary", r#type: "button", onclick: move |_| toggle(id.clone(), done), if done { "Bỏ đánh dấu" } else { "Đánh dấu xong" } } }
                                } }
                            }
                        }
                    }
                }
            }
        }
    }
}
