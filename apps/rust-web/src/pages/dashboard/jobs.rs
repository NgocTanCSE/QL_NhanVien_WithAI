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

//! Dashboard jobs — port đầy đủ dashboard/jobs/page.tsx:
//! search + filter status/department, create/edit/delete, status, featured,
//! deadline, headcount, link public, số ứng viên.

use dioxus::prelude::*;
use serde_json::json;

use super::{fmt_date, DashboardShell};
use crate::api;
use crate::components::icon::Icon;
use crate::components::toast::{toast_err, toast_ok};
use crate::components::ui::{Input, Modal, Table, Textarea};
use crate::types::JobDto;

#[component]
pub fn DashboardJobs() -> Element {
    let mut jobs = use_signal(|| None::<Vec<JobDto>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);

    let mut search = use_signal(String::new);
    let mut filter_status = use_signal(|| "ALL".to_string());
    let mut filter_dept = use_signal(|| "ALL".to_string());

    let mut modal_open = use_signal(|| false);
    let mut editing_id = use_signal(|| None::<String>);
    let mut title = use_signal(String::new);
    let mut department = use_signal(String::new);
    let mut description = use_signal(String::new);
    let mut salary_min = use_signal(String::new);
    let mut salary_max = use_signal(String::new);
    let mut headcount = use_signal(|| "1".to_string());
    let mut status = use_signal(|| "OPEN".to_string());
    let mut deadline = use_signal(String::new);
    let mut is_featured = use_signal(|| false);
    let mut saving = use_signal(|| false);

    use_effect(move || {
        let mut jobs = jobs;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        spawn(async move {
            loading.set(true);
            match api::get_json::<Vec<JobDto>>("/jobs").await {
                Ok(list) => {
                    jobs.set(Some(list));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    });

    let open_create = move |_| {
        editing_id.set(None);
        title.set(String::new());
        department.set(String::new());
        description.set(String::new());
        salary_min.set(String::new());
        salary_max.set(String::new());
        headcount.set("1".to_string());
        status.set("OPEN".to_string());
        deadline.set(String::new());
        is_featured.set(false);
        modal_open.set(true);
    };

    let submit = move |_| {
        let t = title.read().clone();
        let d = department.read().clone();
        if t.trim().is_empty() || d.trim().is_empty() {
            toast_err("Nhập tiêu đề và phòng ban");
            return;
        }
        let smin = salary_min.read().parse::<f64>().ok().filter(|v| *v > 0.0);
        let smax = salary_max.read().parse::<f64>().ok().filter(|v| *v > 0.0);
        if let (Some(a), Some(b)) = (smin, smax) {
            if a > b {
                toast_err("Lương tối thiểu không thể lớn hơn lương tối đa");
                return;
            }
        }
        let dl = deadline.read().clone();
        let body = json!({
            "title": t,
            "department": d,
            "description": description.read().clone(),
            "salaryMin": smin,
            "salaryMax": smax,
            "headcount": headcount.read().parse::<i32>().unwrap_or(1),
            "status": status.read().clone(),
            "isFeatured": is_featured(),
            "deadline": if dl.is_empty() { serde_json::Value::Null } else { serde_json::Value::String(dl) },
        });
        let edit = editing_id.read().clone();
        saving.set(true);
        spawn(async move {
            let result = match edit {
                Some(id) => api::put_json::<serde_json::Value>(&format!("/jobs/{id}"), &body).await,
                None => api::post_json::<serde_json::Value>("/jobs", &body).await,
            };
            match result {
                Ok(_) => {
                    toast_ok("Đã lưu tin tuyển dụng");
                    modal_open.set(false);
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
            saving.set(false);
        });
    };

    let remove = move |id: String| {
        let ok = web_sys::window()
            .and_then(|w| w.confirm_with_message("Xoá tin tuyển dụng này?").ok())
            .unwrap_or(false);
        if !ok {
            return;
        }
        spawn(async move {
            match api::delete_json::<serde_json::Value>(&format!("/jobs/{id}")).await {
                Ok(_) => {
                    toast_ok("Đã xoá tin tuyển dụng");
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let jobs_val = jobs.read().clone().unwrap_or_default();
    let error_val = error.read().clone();
    let q = search.read().to_lowercase();
    let f_status = filter_status.read().clone();
    let f_dept = filter_dept.read().clone();
    let mut departments: Vec<String> = jobs_val
        .iter()
        .filter_map(|j| j.department.clone())
        .collect();
    departments.sort();
    departments.dedup();

    let filtered: Vec<JobDto> = jobs_val
        .iter()
        .filter(|j| {
            (j.title.to_lowercase().contains(&q)
                || j.department
                    .as_deref()
                    .unwrap_or("")
                    .to_lowercase()
                    .contains(&q))
                && (f_status == "ALL" || j.status.as_deref() == Some(f_status.as_str()))
                && (f_dept == "ALL" || j.department.as_deref() == Some(f_dept.as_str()))
        })
        .cloned()
        .collect();
    let filtered_empty = filtered.is_empty();

    rsx! {
        DashboardShell {
            div { style: "display:flex;justify-content:space-between;gap:12px;align-items:flex-end;flex-wrap:wrap;",
                div {
                    h1 { class: "page-title", "Quản lý tin tuyển dụng" }
                    p { class: "page-subtitle", "Danh sách vị trí đang tuyển và lưu trữ." }
                }
                button { class: "btn btn-primary", r#type: "button", onclick: open_create, "+ Đăng tin mới" }
            }

            div { style: "display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;align-items:flex-end;",
                div { style: "flex:1;min-width:220px;",
                    Input { label: Some("Tìm kiếm".to_string()), value: "{search}", placeholder: "Tiêu đề hoặc phòng ban...".to_string(), onchange: move |e: FormEvent| search.set(e.value()) }
                }
                div { class: "field", style: "min-width:150px;margin-top:0;",
                    span { class: "label", "Trạng thái" }
                    select { class: "input", value: "{f_status}", onchange: move |e: FormEvent| filter_status.set(e.value()),
                        option { value: "ALL", "Tất cả" }
                        option { value: "OPEN", "Đang tuyển" }
                        option { value: "DRAFT", "Bản nháp" }
                        option { value: "CLOSED", "Đã đóng" }
                    }
                }
                div { class: "field", style: "min-width:170px;margin-top:0;",
                    span { class: "label", "Phòng ban" }
                    select { class: "input", value: "{f_dept}", onchange: move |e: FormEvent| filter_dept.set(e.value()),
                        option { value: "ALL", "Tất cả" }
                        for d in departments {
                            option { value: "{d}", "{d}" }
                        }
                    }
                }
            }

            if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            if let Some(e) = error_val { div { class: "error", "{e}" } }

            div { style: "margin-top:14px;",
                Table {
                    thead { tr { th { "Vị trí / Phòng ban" } th { "Trạng thái" } th { "Nổi bật" } th { "Hạn chót" } th { "Chỉ tiêu" } th { "Ứng viên" } th { style: "text-align:right;", "Thao tác" } } }
                    tbody {
                        if filtered_empty {
                            tr { td { colspan: "7", class: "hint", style: "text-align:center;padding:30px;", "Không tìm thấy tin tuyển dụng." } }
                        }
                        for job in filtered {
                            {
                                let id = job.id.clone();
                                let st = job.status.clone().unwrap_or_else(|| "OPEN".to_string());
                                let st_label = match st.as_str() { "OPEN" => "Đang tuyển", "DRAFT" => "Bản nháp", "CLOSED" => "Đã đóng", other => other };
                                let st_badge = match st.as_str() { "OPEN" => "badge badge-success", "DRAFT" => "badge badge-warning", "CLOSED" => "badge badge-danger", _ => "badge badge-info" };
                                let featured = job.is_featured.unwrap_or(false);
                                let deadline_lbl = fmt_date(job.deadline.clone());
                                let head = job.head_count.unwrap_or(0);
                                let count = job.applications_count();
                                let public_href = format!("/jobs/{id}");
                                let id_edit = id.clone();
                                let id_del = id.clone();
                                let t = job.title.clone();
                                let dept = job.department.clone().unwrap_or_default();
                                let desc = job.description.clone().unwrap_or_default();
                                let smin = job.salary_min.map(|v| format!("{v:.0}")).unwrap_or_default();
                                let smax = job.salary_max.map(|v| format!("{v:.0}")).unwrap_or_default();
                                let hc = if head > 0 { head.to_string() } else { "1".to_string() };
                                let dl = job.deadline.clone().map(|d| d.chars().take(10).collect::<String>()).unwrap_or_default();
                                rsx! {
                                    tr { key: "{id}",
                                        td {
                                            div { style: "font-weight:800;", "{t}" }
                                            div { class: "hint", "{dept}" }
                                        }
                                        td { span { class: st_badge, "{st_label}" } }
                                        td { if featured { span { class: "featured-star", Icon { name: "star", class: "icon icon-sm" } } } else { "—" } }
                                        td { class: "nowrap", "{deadline_lbl}" }
                                        td { "{head}" }
                                        td { "{count}" }
                                        td { style: "text-align:right;",
                                            div { style: "display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;",
                                                a { href: "{public_href}", target: "_blank", rel: "noopener", class: "btn btn-ghost", "Xem" }
                                                button { class: "btn btn-secondary", r#type: "button",
                                                    onclick: move |_| {
                                                        editing_id.set(Some(id_edit.clone()));
                                                        title.set(t.clone());
                                                        department.set(dept.clone());
                                                        description.set(desc.clone());
                                                        salary_min.set(smin.clone());
                                                        salary_max.set(smax.clone());
                                                        headcount.set(hc.clone());
                                                        status.set(st.clone());
                                                        deadline.set(dl.clone());
                                                        is_featured.set(featured);
                                                        modal_open.set(true);
                                                    },
                                                    "Sửa"
                                                }
                                                button { class: "btn btn-danger", r#type: "button", onclick: move |_| remove(id_del.clone()), "Xoá" }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            Modal {
                open: modal_open(),
                title: Some(if editing_id.read().is_some() { "Sửa tin tuyển dụng".to_string() } else { "Đăng tin mới".to_string() }),
                on_close: move |_| modal_open.set(false),
                div {
                    Input { label: Some("Tiêu đề".to_string()), value: "{title}", onchange: move |e: FormEvent| title.set(e.value()) }
                    div { style: "display:grid;grid-template-columns:1fr 1fr;gap:10px;",
                        Input { label: Some("Phòng ban".to_string()), value: "{department}", onchange: move |e: FormEvent| department.set(e.value()) }
                        div { class: "field",
                            span { class: "label", "Trạng thái" }
                            select { class: "input", value: "{status}", onchange: move |e: FormEvent| status.set(e.value()),
                                option { value: "OPEN", "Đang tuyển" }
                                option { value: "DRAFT", "Bản nháp" }
                                option { value: "CLOSED", "Đã đóng" }
                            }
                        }
                    }
                    Textarea { label: Some("Mô tả".to_string()), value: "{description}", placeholder: "Mô tả công việc, quyền lợi...".to_string(), onchange: move |e: FormEvent| description.set(e.value()) }
                    div { style: "display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;",
                        Input { label: Some("Lương min".to_string()), r#type: "number".to_string(), value: "{salary_min}", onchange: move |e: FormEvent| salary_min.set(e.value()) }
                        Input { label: Some("Lương max".to_string()), r#type: "number".to_string(), value: "{salary_max}", onchange: move |e: FormEvent| salary_max.set(e.value()) }
                        Input { label: Some("Chỉ tiêu".to_string()), r#type: "number".to_string(), value: "{headcount}", onchange: move |e: FormEvent| headcount.set(e.value()) }
                    }
                    div { style: "display:grid;grid-template-columns:1fr 1fr;gap:10px;",
                        div { class: "field",
                            span { class: "label", "Hạn chót" }
                            input { class: "input", r#type: "date", value: "{deadline}", oninput: move |e: FormEvent| deadline.set(e.value()) }
                        }
                        label { class: "field", style: "flex-direction:row;align-items:center;gap:8px;margin-top:22px;",
                            input { r#type: "checkbox", checked: is_featured(), onchange: move |e: FormEvent| is_featured.set(e.checked()) }
                            span { "Tin nổi bật" }
                        }
                    }
                    button { class: "btn btn-primary", style: "margin-top:12px;width:100%;", disabled: saving(), onclick: submit,
                        if saving() { "Đang lưu..." } else { "Lưu tin" }
                    }
                }
            }
        }
    }
}
