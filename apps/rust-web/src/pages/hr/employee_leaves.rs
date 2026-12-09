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
use crate::components::ui::{BtnVariant, Button, Input, Select, Table};
use crate::pages::dashboard::DashboardShell;

#[component]
pub fn EmployeeLeaves() -> Element {
    let mut rows = use_signal(|| None::<Vec<Value>>);
    let mut balance = use_signal(|| None::<Value>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);
    let mut start_date = use_signal(String::new);
    let mut end_date = use_signal(String::new);
    let mut reason = use_signal(String::new);
    let mut leave_type = use_signal(|| "ANNUAL".to_string());

    use_effect(move || {
        let mut rows = rows;
        let mut balance = balance;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        spawn(async move {
            loading.set(true);
            match api::get_json::<Vec<Value>>("/leaves/my-leaves").await {
                Ok(list) => {
                    rows.set(Some(list));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            if let Ok(b) = api::get_json::<Value>("/leaves/balance").await {
                balance.set(Some(b));
            }
            loading.set(false);
        });
    });

    let submit = move |_| {
        let start = start_date.read().clone();
        let end = end_date.read().clone();
        let why = reason.read().clone();
        let ty = leave_type.read().clone();
        if start.is_empty() || end.is_empty() || why.trim().is_empty() {
            toast_err("Nhập đủ ngày bắt đầu, kết thúc, lý do");
            return;
        }
        spawn(async move {
            let body = json!({ "startDate": start, "endDate": end, "reason": why, "type": ty });
            match api::post_json::<Value>("/leaves", &body).await {
                Ok(_) => {
                    toast_ok("Đã gửi đơn nghỉ phép");
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let rows_val = rows.read().clone().unwrap_or_default();
    let balance_val = balance.read().clone();
    let error_val = error.read().clone();
    let total = balance_val
        .as_ref()
        .and_then(|b| b.get("total"))
        .and_then(|v| v.as_i64())
        .unwrap_or(12);
    let used = balance_val
        .as_ref()
        .and_then(|b| b.get("used"))
        .and_then(|v| v.as_i64())
        .unwrap_or(0);
    let remaining = balance_val
        .as_ref()
        .and_then(|b| b.get("remaining"))
        .and_then(|v| v.as_i64())
        .unwrap_or(12);

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Nghỉ phép của tôi" }
            p { class: "page-subtitle", "Phép năm: {used}/{total} đã dùng · còn {remaining} ngày." }
            div { class: "leave-grid", style: "margin-top:14px;",
                form { class: "card", style: "max-width:none;",
                    div { class: "card-title", style: "font-size:16px;", "Tạo đơn nghỉ" }
                    Input { label: Some("Từ ngày".to_string()), r#type: "date".to_string(), value: "{start_date}", onchange: move |e: FormEvent| start_date.set(e.value()) }
                    Input { label: Some("Đến ngày".to_string()), r#type: "date".to_string(), value: "{end_date}", onchange: move |e: FormEvent| end_date.set(e.value()) }
                    Select {
                        label: Some("Loại".to_string()),
                        value: "{leave_type}",
                        options: vec![("ANNUAL".to_string(), "Phép năm".to_string()), ("SICK".to_string(), "Nghỉ ốm".to_string()), ("UNPAID".to_string(), "Không lương".to_string())],
                        onchange: move |e: FormEvent| leave_type.set(e.value()),
                    }
                    Input { label: Some("Lý do".to_string()), value: "{reason}", onchange: move |e: FormEvent| reason.set(e.value()) }
                    Button { variant: BtnVariant::Primary, onclick: submit, "Gửi đơn" }
                }
                div {
                    if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
                    if let Some(e) = error_val { div { class: "error", "{e}" } }
                    Table {
                        thead { tr { th { "Loại" } th { "Từ" } th { "Đến" } th { "Trạng thái" } } }
                        tbody {
                            if rows_val.is_empty() { tr { td { colspan: "4", class: "hint", style: "text-align:center;padding:30px;", "Chưa có đơn" } } }
                            for r in rows_val {
                                {
                                    let ty = r.get("type").and_then(|v| v.as_str()).unwrap_or("");
                                    let start = iso_date(r.get("start_date").and_then(|v| v.as_str()).map(str::to_string));
                                    let end = iso_date(r.get("end_date").and_then(|v| v.as_str()).map(str::to_string));
                                    let status = r.get("status").and_then(|v| v.as_str()).unwrap_or("");
                                    let cls = if status == "APPROVED" { "badge badge-success" } else if status == "REJECTED" { "badge badge-danger" } else { "badge badge-info" };
                                    rsx! { tr {
                                        td { "{ty}" }
                                        td { "{start}" }
                                        td { "{end}" }
                                        td { span { class: cls, "{status}" } }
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
