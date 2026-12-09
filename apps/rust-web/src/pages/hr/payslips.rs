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
use crate::components::ui::{BtnVariant, Button, Input, Table};
use crate::pages::dashboard::{is_hr_admin, DashboardShell};

fn money(v: Option<&Value>) -> String {
    let n = v.and_then(|x| x.as_f64()).unwrap_or(0.0);
    format!("{n:.0} VND")
}

#[component]
pub fn HrPayslips() -> Element {
    let mut rows = use_signal(|| None::<Vec<Value>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);
    let mut month = use_signal(|| "".to_string());
    let mut year = use_signal(|| "".to_string());

    use_effect(move || {
        let mut rows = rows;
        let mut error = error;
        let mut loading = loading;
        let month = month();
        let year = year();
        let _ = reload();
        spawn(async move {
            loading.set(true);
            let mut params = Vec::new();
            if !month.is_empty() {
                params.push(format!("month={month}"));
            }
            if !year.is_empty() {
                params.push(format!("year={year}"));
            }
            let path = if params.is_empty() {
                "/payslips/all".to_string()
            } else {
                format!("/payslips/all?{}", params.join("&"))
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

    let generate = move |_| {
        let m = month.read().parse::<i32>().ok();
        let y = year.read().parse::<i32>().ok();
        let (Some(m), Some(y)) = (m, y) else {
            toast_err("Nhập tháng/năm");
            return;
        };
        spawn(async move {
            match api::post_json::<Value>(
                "/payslips/generate-monthly",
                &json!({ "month": m, "year": y }),
            )
            .await
            {
                Ok(v) => {
                    toast_ok(
                        v.get("message")
                            .and_then(|m| m.as_str())
                            .unwrap_or("Đã tạo phiếu lương"),
                    );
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
            h1 { class: "page-title", "Quản lý lương" }
            p { class: "page-subtitle", "Chốt lương tháng, xem và xuất phiếu lương." }
            if !is_hr_admin() {
                div { class: "card", style: "max-width:none;margin-top:16px;", div { class: "hint", "Cần quyền HR/Admin." } }
            } else {
                div { style: "display:flex; gap:10px; margin-top:14px; align-items:flex-end; flex-wrap:wrap;",
                    div { style: "width:120px;", Input { label: Some("Tháng".to_string()), r#type: "number".to_string(), value: "{month}", onchange: move |e: FormEvent| month.set(e.value()) } }
                    div { style: "width:140px;", Input { label: Some("Năm".to_string()), r#type: "number".to_string(), value: "{year}", onchange: move |e: FormEvent| year.set(e.value()) } }
                    Button { variant: BtnVariant::Secondary, onclick: move |_| reload.set(reload() + 1), "Tải danh sách" }
                    Button { variant: BtnVariant::Primary, onclick: generate, "Tạo phiếu tháng" }
                }
                if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
                if let Some(e) = error_val { div { class: "error", "{e}" } }
                div { style: "margin-top:14px;",
                    Table {
                        thead { tr { th { "Kỳ lương" } th { "User" } th { "Lương CB" } th { "Khấu trừ" } th { "Thực nhận" } th { "Trạng thái" } th { "" } } }
                        tbody {
                            if rows_val.is_empty() { tr { td { colspan: "7", class: "hint", style: "text-align:center;padding:30px;", "Chưa có phiếu lương" } } }
                            for r in rows_val {
                                {
                                    let id = r.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let m = r.get("month").and_then(|v| v.as_i64()).unwrap_or(0);
                                    let y = r.get("year").and_then(|v| v.as_i64()).unwrap_or(0);
                                    let uid = r.get("user_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let status = r.get("status").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let href = format!("{}/payslips/{}/export", api::api_base(), id);
                                    rsx! {
                                        tr { key: "{id}",
                                            td { "{m}/{y}" }
                                            td { class: "hint", "{uid}" }
                                            td { "{money(r.get(\"base_salary\"))}" }
                                            td { "{money(r.get(\"deductions\"))}" }
                                            td { style: "font-weight:800;", "{money(r.get(\"net_salary\"))}" }
                                            td { span { class: "badge badge-info", "{status}" } }
                                            td { a { href, target: "_blank", rel: "noopener", style: "color:var(--accent);font-weight:700;", "PDF" } }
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
