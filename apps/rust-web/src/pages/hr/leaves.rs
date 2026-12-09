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

use super::helpers::iso_date;
use crate::api;
use crate::components::toast::{toast_err, toast_ok};
use crate::components::ui::Table;
use crate::pages::dashboard::{is_hr_admin, DashboardShell};

#[component]
pub fn HrLeaves() -> Element {
    let mut rows = use_signal(|| None::<Vec<Value>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);
    let mut filter = use_signal(|| "".to_string());

    use_effect(move || {
        let mut rows = rows;
        let mut error = error;
        let mut loading = loading;
        let filter = filter();
        let _ = reload();
        spawn(async move {
            loading.set(true);
            let path = if filter.is_empty() {
                "/leaves/all".to_string()
            } else {
                format!("/leaves/all?status={filter}")
            };
            match api::get_json::<Vec<Value>>(&path).await {
                Ok(list) => {
                    rows.set(Some(list));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    });

    let decide = move |id: String, status: &'static str| {
        spawn(async move {
            let body = json!({ "status": status });
            match api::put_json::<Value>(&format!("/leaves/{id}/status"), &body).await {
                Ok(_) => {
                    toast_ok("Đã cập nhật đơn nghỉ phép");
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let rows_val = rows.read().clone().unwrap_or_default();
    let error_val = error.read().clone();
    let can = is_hr_admin();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Duyệt nghỉ phép" }
            p { class: "page-subtitle", "Đơn nghỉ phép của nhân viên." }
            if !can {
                div { class: "card", style: "max-width:none;margin-top:16px;", div { class: "hint", "Cần quyền HR/Admin." } }
            } else {
                div { style: "display:flex; gap:8px; margin-top:14px; flex-wrap:wrap;",
                    for (value, label) in [("", "Tất cả"), ("PENDING", "Chờ duyệt"), ("APPROVED", "Đã duyệt"), ("REJECTED", "Từ chối")] {
                        {
                            let active = filter() == value;
                            let bg = if active { "var(--accent)" } else { "transparent" };
                            let fg = if active { "#0b0b0c" } else { "var(--muted)" };
                            rsx! { button {
                                class: "btn btn-sm", style: "border:1px solid var(--line);background:{bg};color:{fg};",
                                onclick: move |_| filter.set(value.to_string()),
                                "{label}"
                            } }
                        }
                    }
                }
                if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
                if let Some(e) = error_val { div { class: "error", "{e}" } }
                div { style: "margin-top:14px;",
                    Table {
                        thead { tr { th { "Nhân viên" } th { "Loại" } th { "Từ" } th { "Đến" } th { "Lý do" } th { "Trạng thái" } th { "Thao tác" } } }
                        tbody {
                            if rows_val.is_empty() { tr { td { colspan: "7", class: "hint", style: "text-align:center;padding:30px;", "Chưa có đơn" } } }
                            for r in rows_val {
                                {
                                    let id = r.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let name = r.get("full_name").and_then(|v| v.as_str()).or_else(|| r.get("email").and_then(|v| v.as_str())).unwrap_or("").to_string();
                                    let ty = r.get("type").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let start = iso_date(r.get("start_date").and_then(|v| v.as_str()).map(str::to_string));
                                    let end = iso_date(r.get("end_date").and_then(|v| v.as_str()).map(str::to_string));
                                    let reason = r.get("reason").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let status = r.get("status").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let pending = status == "PENDING";
                                    let id_approve = id.clone();
                                    let id_reject = id.clone();
                                    rsx! {
                                        tr { key: "{id}",
                                            td { "{name}" }
                                            td { "{ty}" }
                                            td { class: "nowrap", "{start}" }
                                            td { class: "nowrap", "{end}" }
                                            td { class: "hint", "{reason}" }
                                            td { span { class: "badge badge-info", "{status}" } }
                                            td {
                                                if pending {
                                                    div { style: "display:flex; gap:8px;",
                                                        button { class: "btn btn-primary", r#type: "button", onclick: move |_| decide(id_approve.clone(), "APPROVED"), "Duyệt" }
                                                        button { class: "btn btn-danger", r#type: "button", onclick: move |_| decide(id_reject.clone(), "REJECTED"), "Từ chối" }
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
    }
}
