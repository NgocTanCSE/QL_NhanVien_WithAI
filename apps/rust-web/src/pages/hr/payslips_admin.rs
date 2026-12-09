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
use crate::pages::dashboard::{is_hr_admin, DashboardShell};

#[component]
pub fn PayslipsAdmin() -> Element {
    let mut rows = use_signal(|| None::<Vec<Value>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);

    use_future(move || {
        let mut rows = rows;
        let mut error = error;
        let mut loading = loading;
        async move {
            match api::get_json::<Vec<Value>>("/payslips/all").await {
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
            h1 { class: "page-title", "Bảng lương (Admin)" }
            p { class: "page-subtitle", "Tổng hợp phiếu lương toàn công ty." }
            if !is_hr_admin() {
                div { class: "card", style: "max-width:none;margin-top:16px;", div { class: "hint", "Cần quyền HR/Admin." } }
            } else if loading() {
                div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } }
            } else {
                if let Some(e) = error_val { div { class: "error", "{e}" } }
                Table {
                    thead { tr { th { "Kỳ" } th { "User" } th { "Lương CB" } th { "Thực nhận" } th { "Trạng thái" } th { "" } } }
                    tbody {
                        if rows_val.is_empty() { tr { td { colspan: "6", class: "hint", style: "text-align:center;padding:30px;", "Chưa có phiếu lương" } } }
                        for r in rows_val {
                            {
                                let id = r.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let m = r.get("month").and_then(|v| v.as_i64()).unwrap_or(0);
                                let y = r.get("year").and_then(|v| v.as_i64()).unwrap_or(0);
                                let uid = r.get("user_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let base = r.get("base_salary").and_then(|v| v.as_f64()).unwrap_or(0.0);
                                let net = r.get("net_salary").and_then(|v| v.as_f64()).unwrap_or(0.0);
                                let status = r.get("status").and_then(|v| v.as_str()).unwrap_or("");
                                let href = format!("{}/payslips/{}/export", api::api_base(), id);
                                rsx! { tr { key: "{id}",
                                    td { "{m}/{y}" }
                                    td { class: "hint", "{uid}" }
                                    td { "{base:.0} VND" }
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
