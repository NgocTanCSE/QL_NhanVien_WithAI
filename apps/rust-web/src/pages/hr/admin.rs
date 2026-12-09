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
use crate::components::ui::Table;
use crate::pages::dashboard::DashboardShell;
use crate::router::Route;

fn can_admin() -> bool {
    crate::auth::load_user()
        .as_ref()
        .and_then(|u| u.get("role"))
        .and_then(|v| v.as_str())
        .map(|r| r == "ADMIN")
        .unwrap_or(false)
}

#[component]
pub fn Admin() -> Element {
    let mut dash = use_signal(|| None::<Value>);
    let mut stats = use_signal(|| None::<Value>);
    let mut users = use_signal(|| None::<Vec<Value>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);

    use_future(move || {
        let mut dash = dash;
        let mut stats = stats;
        let mut users = users;
        let mut error = error;
        let mut loading = loading;
        async move {
            match api::get_json::<Value>("/reports/dashboard").await {
                Ok(v) => dash.set(Some(v)),
                Err(e) => error.set(Some(e.message)),
            }
            if let Ok(v) = api::get_json::<Value>("/reports/system-stats").await {
                stats.set(Some(v));
            }
            if let Ok(v) = api::get_json::<Vec<Value>>("/users").await {
                users.set(Some(v));
            }
            loading.set(false);
        }
    });

    let dash_val = dash.read().clone();
    let stats_val = stats.read().clone();
    let error_val = error.read().clone();
    let n = |v: Option<&Value>, key: &str| {
        v.and_then(|x| x.get(key))
            .and_then(|x| x.as_i64())
            .unwrap_or(0)
    };
    let mut latest_users = users.read().clone().unwrap_or_default();
    latest_users.sort_by(|a, b| {
        b.get("created_at")
            .and_then(|v| v.as_str())
            .cmp(&a.get("created_at").and_then(|v| v.as_str()))
    });
    latest_users.truncate(5);
    let roles = stats_val
        .as_ref()
        .and_then(|s| s.get("roleDistribution"))
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Trang quản trị" }
            p { class: "page-subtitle", "Tổng quan hệ thống dành cho Admin." }
            if !can_admin() {
                div { class: "card", style: "max-width:none;margin-top:16px;", div { class: "hint", "Trang này chỉ dành cho ADMIN." } }
            } else {
                if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
                if let Some(e) = error_val { div { class: "error", "{e}" } }
                div { class: "metrics-grid", style: "gap:12px; margin-top:16px;",
                    div { class: "card", style: "max-width:none;", div { class: "hint", "Người dùng" } div { style: "font-size:30px;font-weight:900;color:var(--accent);", "{n(dash_val.as_ref(), \"totalUsers\")}" } }
                    div { class: "card", style: "max-width:none;", div { class: "hint", "Tin tuyển dụng" } div { style: "font-size:30px;font-weight:900;color:var(--accent);", "{n(dash_val.as_ref(), \"totalJobs\")}" } }
                    div { class: "card", style: "max-width:none;", div { class: "hint", "Ứng viên" } div { style: "font-size:30px;font-weight:900;color:var(--accent);", "{n(dash_val.as_ref(), \"totalCandidates\")}" } }
                    div { class: "card", style: "max-width:none;", div { class: "hint", "Hồ sơ" } div { style: "font-size:30px;font-weight:900;color:var(--accent);", "{n(dash_val.as_ref(), \"totalApplications\")}" } }
                }
                div { class: "split-grid", style: "margin-top:18px;",
                    div { class: "card", style: "max-width:none;",
                        div { class: "card-title", style: "font-size:16px;", "Phân bổ vai trò" }
                        for r in roles {
                            {let name = r.get("name").and_then(|v| v.as_str()).unwrap_or("").to_string();
                             let value = r.get("value").and_then(|v| v.as_i64()).unwrap_or(0);
                             rsx! { div { style: "display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line);", span { "{name}" } span { style: "font-weight:800;color:var(--accent);", "{value}" } } }}
                        }
                    }
                    div { class: "card", style: "max-width:none;",
                        div { class: "card-title", style: "font-size:16px;", "Lối tắt" }
                        div { style: "display:flex;flex-direction:column;gap:8px;",
                            Link { to: Route::Users {}, class: "btn btn-secondary", style: "text-align:center;", "Quản lý người dùng" }
                            Link { to: Route::AdminPosts {}, class: "btn btn-secondary", style: "text-align:center;", "Quản lý bài viết" }
                            Link { to: Route::AdminLogs {}, class: "btn btn-secondary", style: "text-align:center;", "Lịch sử hệ thống" }
                        }
                    }
                }
                div { class: "card", style: "max-width:none; margin-top:18px;",
                    div { class: "card-title", style: "font-size:16px;", "Thành viên mới nhất" }
                    for u in latest_users {
                        {
                            let email = u.get("email").and_then(|v| v.as_str()).unwrap_or("").to_string();
                            let role = u.get("role").and_then(|v| v.as_str()).unwrap_or("").to_string();
                            let created = iso_datetime(u.get("created_at").and_then(|v| v.as_str()).map(str::to_string));
                            let initial = email.chars().next().unwrap_or('?').to_ascii_uppercase();
                            rsx! {
                                div { style: "display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid var(--line);",
                                    div { style: "display:flex;align-items:center;gap:10px;min-width:0;",
                                        div { style: "width:28px;height:28px;border-radius:50%;background:var(--surface-2);display:flex;align-items:center;justify-content:center;font-weight:800;color:var(--muted);", "{initial}" }
                                        div {
                                            div { style: "font-weight:700;font-size:12px;", "{email}" }
                                            div { class: "hint", "{role}" }
                                        }
                                    }
                                    div { class: "hint", "{created}" }
                                }
                            }
                        }
                    }
                    div { style: "margin-top:10px;", Link { to: Route::Users {}, class: "btn btn-secondary", "Tất cả người dùng" } }
                }

                div { style: "margin-top:18px;",
                    Table {
                        thead { tr { th { "Chỉ số" } th { "Giá trị" } } }
                        tbody {
                            tr { td { "Uptime (giây)" } td { "{n(stats_val.as_ref(), \"uptimeSeconds\")}" } }
                            tr { td { "RAM" } td { "{stats_val.as_ref().and_then(|s| s.get(\"memory\")).and_then(|m| m.get(\"rss\")).and_then(|v| v.as_str()).unwrap_or(\"—\")}" } }
                            tr { td { "Tổng hồ sơ" } td { "{n(stats_val.as_ref(), \"totalApplications\")}" } }
                        }
                    }
                }
            }
        }
    }
}
