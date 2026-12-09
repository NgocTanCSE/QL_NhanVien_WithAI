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

use super::{fmt_date, DashboardShell};
use crate::api;
use crate::router::Route;

#[component]
pub fn PipelineDetail(id: String) -> Element {
    let app_id = id.clone();
    let mut app = use_signal(|| None::<Value>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);

    use_future(move || {
        let app_id = app_id.clone();
        let mut app = app;
        let mut error = error;
        let mut loading = loading;
        async move {
            match api::get_json::<Value>(&format!("/applications/{app_id}")).await {
                Ok(a) => app.set(Some(a)),
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        }
    });

    let app_val = app.read().clone();
    let error_val = error.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Chi tiết Pipeline" }
            if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            if let Some(e) = error_val { div { class: "error", "{e}" } }
            if let Some(a) = app_val {
                {
                    let name = a.pointer("/candidate/fullName").and_then(|v| v.as_str()).unwrap_or("Ứng viên").to_string();
                    let job = a.pointer("/job/title").and_then(|v| v.as_str()).unwrap_or("-").to_string();
                    let status = a.get("status").and_then(|v| v.as_str()).unwrap_or("NEW").to_string();
                    let applied = fmt_date(a.get("appliedAt").and_then(|v| v.as_str()).map(str::to_string));
                    let app_id = a.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                    rsx! {
                        div { class: "card", style: "max-width:none; margin-top:16px;",
                            div { class: "card-title", "{name}" }
                            div { class: "hint", "Vị trí: {job}" }
                            div { class: "hint", "Trạng thái: {status}" }
                            div { class: "hint", "Ngày nộp: {applied}" }
                            div { style: "margin-top:12px;",
                                Link { to: Route::ApplicationDetail { id: app_id }, style: "color:var(--accent); font-weight:800;", "Mở hồ sơ đầy đủ →" }
                            }
                        }
                    }
                }
            }
        }
    }
}
