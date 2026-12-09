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

fn kpi(label: &str, value: i64) -> Element {
    rsx! {
        div { class: "card", style: "max-width:none; padding:18px;",
            div { style: "font-size:11px; font-weight:900; letter-spacing:.14em; text-transform:uppercase; color:var(--muted);", "{label}" }
            div { style: "font-size:32px; font-weight:900; color:var(--accent); margin-top:6px;", "{value}" }
        }
    }
}

#[component]
pub fn Reports() -> Element {
    let mut dash = use_signal(|| None::<Value>);
    let mut funnel = use_signal(|| None::<Vec<Value>>);
    let mut sources = use_signal(|| None::<Vec<Value>>);
    let mut stats = use_signal(|| None::<Value>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);

    use_future(move || {
        let mut dash = dash;
        let mut funnel = funnel;
        let mut sources = sources;
        let mut stats = stats;
        let mut error = error;
        let mut loading = loading;
        async move {
            match api::get_json::<Value>("/reports/dashboard").await {
                Ok(v) => {
                    dash.set(Some(v));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            if let Ok(v) = api::get_json::<Vec<Value>>("/reports/funnel").await {
                funnel.set(Some(v));
            }
            if let Ok(v) = api::get_json::<Vec<Value>>("/reports/sources").await {
                sources.set(Some(v));
            }
            if let Ok(v) = api::get_json::<Value>("/reports/system-stats").await {
                stats.set(Some(v));
            }
            loading.set(false);
        }
    });

    let dash_val = dash.read().clone();
    let funnel_val = funnel.read().clone().unwrap_or_default();
    let sources_val = sources.read().clone().unwrap_or_default();
    let stats_val = stats.read().clone();
    let error_val = error.read().clone();

    let n = |v: Option<&Value>, key: &str| {
        v.and_then(|x| x.get(key))
            .and_then(|x| x.as_i64())
            .unwrap_or(0)
    };

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Báo cáo & Phân tích" }
            p { class: "page-subtitle", "Tổng quan tuyển dụng, phễu ứng viên và nguồn ứng tuyển." }
            if !is_hr_admin() {
                div { class: "card", style: "max-width:none;margin-top:16px;", div { class: "hint", "Cần quyền HR/Admin." } }
            } else {
                if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
                if let Some(e) = error_val { div { class: "error", "{e}" } }
                div { class: "kpi-grid",
                    {kpi("Tin đang mở", n(dash_val.as_ref(), "totalJobs"))}
                    {kpi("Ứng viên", n(dash_val.as_ref(), "totalCandidates"))}
                    {kpi("Hồ sơ", n(dash_val.as_ref(), "totalApplications"))}
                    {kpi("PV sắp tới", n(dash_val.as_ref(), "pendingInterviews"))}
                    {kpi("Người dùng", n(dash_val.as_ref(), "totalUsers"))}
                }
                h3 { class: "section-title", style: "margin-top:24px;", "Phễu theo tin tuyển dụng" }
                Table {
                    thead { tr { th { "Vị trí" } th { "Mới" } th { "Sàng lọc" } th { "Phỏng vấn" } th { "Offer" } th { "Đã tuyển" } th { "Từ chối" } th { "Tổng" } } }
                    tbody {
                        if funnel_val.is_empty() { tr { td { colspan: "8", class: "hint", style: "text-align:center;padding:30px;", "Chưa có dữ liệu" } } }
                        for r in funnel_val {
                            {
                                let title = r.get("job_title").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let get = |k: &str| r.get(k).and_then(|v| v.as_i64()).unwrap_or(0);
                                rsx! { tr {
                                    td { style: "font-weight:700;", "{title}" }
                                    td { "{get(\"new_count\")}" }
                                    td { "{get(\"screening_count\")}" }
                                    td { "{get(\"interview_count\")}" }
                                    td { "{get(\"offer_count\")}" }
                                    td { "{get(\"hired_count\")}" }
                                    td { "{get(\"rejected_count\")}" }
                                    td { style: "font-weight:800;color:var(--accent);", "{get(\"total\")}" }
                                } }
                            }
                        }
                    }
                }
                div { class: "split-grid", style: "margin-top:20px;",
                    div { class: "card", style: "max-width:none;",
                        div { class: "card-title", style: "font-size:16px;", "Nguồn ứng viên" }
                        for s in sources_val {
                            {let name = s.get("source").and_then(|v| v.as_str()).unwrap_or("").to_string();
                             let count = s.get("count").and_then(|v| v.as_i64()).unwrap_or(0);
                             rsx! { div { style: "display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);",
                                span { "{name}" }
                                span { style: "font-weight:800;color:var(--accent);", "{count}" }
                             } }}
                        }
                    }
                    div { class: "card", style: "max-width:none;",
                        div { class: "card-title", style: "font-size:16px;", "Thống kê hệ thống" }
                        if let Some(s) = stats_val {
                            div { style: "display:flex;justify-content:space-between;padding:6px 0;", span { "Tin tuyển dụng" } span { style: "font-weight:800;", "{n(Some(&s), \"totalJobs\")}" } }
                            div { style: "display:flex;justify-content:space-between;padding:6px 0;", span { "Hồ sơ" } span { style: "font-weight:800;", "{n(Some(&s), \"totalApplications\")}" } }
                            div { style: "display:flex;justify-content:space-between;padding:6px 0;", span { "Ứng viên" } span { style: "font-weight:800;", "{n(Some(&s), \"totalCandidates\")}" } }
                            div { style: "display:flex;justify-content:space-between;padding:6px 0;", span { "Uptime (giây)" } span { style: "font-weight:800;", "{n(Some(&s), \"uptimeSeconds\")}" } }
                            div { class: "hint", "RAM: {s.get(\"memory\").and_then(|m| m.get(\"rss\")).and_then(|v| v.as_str()).unwrap_or(\"—\")}" }
                        } else {
                            div { class: "hint", "Chỉ ADMIN xem được thống kê hệ thống." }
                        }
                    }
                }
            }
        }
    }
}
