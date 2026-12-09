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
use serde_json::Value;

use crate::api;
use crate::components::ui::Table;
use crate::pages::dashboard::DashboardShell;

#[component]
pub fn EmployeePayslips() -> Element {
    let mut rows = use_signal(|| None::<Vec<Value>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);

    use_future(move || {
        let mut rows = rows;
        let mut error = error;
        let mut loading = loading;
        async move {
            match api::get_json::<Vec<Value>>("/payslips/my-payslips").await {
                Ok(list) => {
                    rows.set(Some(list));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        }
    });

    let rows_val = rows.read().clone().unwrap_or_default();
    let error_val = error.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Phiếu lương của tôi" }
            p { class: "page-subtitle", "Lịch sử phiếu lương theo tháng." }
            if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            if let Some(e) = error_val { div { class: "error", "{e}" } }
            div { style: "margin-top:14px;",
                Table {
                    thead { tr { th { "Kỳ lương" } th { "Lương CB" } th { "Thưởng" } th { "Khấu trừ" } th { "Thực nhận" } th { "Trạng thái" } th { "" } } }
                    tbody {
                        if rows_val.is_empty() { tr { td { colspan: "7", class: "hint", style: "text-align:center;padding:30px;", "Chưa có phiếu lương" } } }
                        for r in rows_val {
                            {
                                let id = r.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let m = r.get("month").and_then(|v| v.as_i64()).unwrap_or(0);
                                let y = r.get("year").and_then(|v| v.as_i64()).unwrap_or(0);
                                let base = r.get("base_salary").and_then(|v| v.as_f64()).unwrap_or(0.0);
                                let bonus = r.get("bonus").and_then(|v| v.as_f64()).unwrap_or(0.0);
                                let ded = r.get("deductions").and_then(|v| v.as_f64()).unwrap_or(0.0);
                                let net = r.get("net_salary").and_then(|v| v.as_f64()).unwrap_or(0.0);
                                let status = r.get("status").and_then(|v| v.as_str()).unwrap_or("");
                                let href = format!("{}/payslips/{}/export", api::api_base(), id);
                                rsx! { tr { key: "{id}",
                                    td { "{m}/{y}" }
                                    td { "{base:.0}" }
                                    td { "{bonus:.0}" }
                                    td { "{ded:.0}" }
                                    td { style: "font-weight:800;", "{net:.0} VND" }
                                    td { span { class: "badge badge-info", "{status}" } }
                                    td { a { href, target: "_blank", rel: "noopener", style: "color:var(--accent);font-weight:700;", "PDF" } }
                                } }
                            }
                        }
                    }
                }
            }
        }
    }
}
