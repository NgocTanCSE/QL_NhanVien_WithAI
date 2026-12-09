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

use super::helpers::iso_datetime;
use crate::api;
use crate::components::ui::{BtnVariant, Button, Table};
use crate::pages::dashboard::DashboardShell;

fn can_admin() -> bool {
    crate::auth::load_user()
        .as_ref()
        .and_then(|u| u.get("role"))
        .and_then(|v| v.as_str())
        .map(|r| r == "ADMIN")
        .unwrap_or(false)
}

#[component]
pub fn AdminLogs() -> Element {
    let mut rows = use_signal(|| None::<Vec<Value>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut page = use_signal(|| 1i64);
    let mut reload = use_signal(|| 0);

    use_effect(move || {
        let mut rows = rows;
        let mut error = error;
        let mut loading = loading;
        let p = page();
        let _ = reload();
        spawn(async move {
            loading.set(true);
            match api::get_json::<Vec<Value>>(&format!("/audit/logs?page={p}&limit=50")).await {
                Ok(list) => {
                    rows.set(Some(list));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    });

    let rows_val = rows.read().clone().unwrap_or_default();
    let error_val = error.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Lịch sử hệ thống" }
            p { class: "page-subtitle", "Audit log các thao tác quan trọng." }
            if !can_admin() {
                div { class: "card", style: "max-width:none;margin-top:16px;", div { class: "hint", "Chỉ ADMIN xem được trang này." } }
            } else {
                if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
                if let Some(e) = error_val { div { class: "error", "{e}" } }
                Table {
                    thead { tr { th { "Thời gian" } th { "Hành động" } th { "Đối tượng" } th { "Entity ID" } th { "Chi tiết" } } }
                    tbody {
                        if rows_val.is_empty() { tr { td { colspan: "5", class: "hint", style: "text-align:center;padding:30px;", "Chưa có log" } } }
                        for r in rows_val {
                            {
                                let action = r.get("action").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let entity = r.get("entity").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let entity_id = r.get("entity_id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let details = r.get("details").map(|v| v.to_string()).unwrap_or_default();
                                let date = iso_datetime(r.get("created_at").and_then(|v| v.as_str()).map(str::to_string));
                                rsx! { tr {
                                    td { class: "hint nowrap", "{date}" }
                                    td { style: "font-weight:700;", "{action}" }
                                    td { "{entity}" }
                                    td { class: "hint", "{entity_id}" }
                                    td { class: "hint", style: "max-width:320px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;", "{details}" }
                                } }
                            }
                        }
                    }
                }
                div { style: "display:flex;gap:8px;margin-top:12px;",
                    Button { variant: BtnVariant::Secondary, disabled: page() <= 1, onclick: move |_| page.set((page() - 1).max(1)), "Trang trước" }
                    span { class: "hint", style: "align-self:center;", "Trang {page()}" }
                    Button { variant: BtnVariant::Secondary, onclick: move |_| page.set(page() + 1), "Trang sau" }
                }
            }
        }
    }
}
