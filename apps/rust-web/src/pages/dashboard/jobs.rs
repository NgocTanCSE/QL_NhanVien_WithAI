use dioxus::prelude::*;
use serde_json::json;

use super::{fmt_date, DashboardShell};
use crate::api;
use crate::components::toast::{toast_err, toast_ok};
use crate::types::JobDto;

#[component]
pub fn DashboardJobs() -> Element {
    let mut jobs = use_signal(|| None::<Vec<JobDto>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut title = use_signal(String::new);
    let mut department = use_signal(String::new);
    let mut salary_min = use_signal(String::new);
    let mut salary_max = use_signal(String::new);
    let mut description = use_signal(String::new);
    let mut headcount = use_signal(|| "1".to_string());
    let mut reload = use_signal(|| 0);

    use_future(move || {
        let mut jobs = jobs;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        async move {
            loading.set(true);
            match api::get_json::<Vec<JobDto>>("/jobs").await {
                Ok(list) => {
                    jobs.set(Some(list));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        }
    });

    let create = move |_| {
        let body = json!({
            "title": title.read().clone(),
            "department": department.read().clone(),
            "description": description.read().clone(),
            "salaryMin": salary_min.read().parse::<f64>().ok(),
            "salaryMax": salary_max.read().parse::<f64>().ok(),
            "headcount": headcount.read().parse::<i32>().unwrap_or(1),
        });
        spawn(async move {
            match api::post_json::<serde_json::Value>("/jobs", &body).await {
                Ok(_) => {
                    toast_ok("Đã tạo tin tuyển dụng");
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let jobs_val = jobs.read().clone().unwrap_or_default();
    let jobs_empty = jobs_val.is_empty();
    let error_val = error.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Tin tuyển dụng" }
            p { class: "page-subtitle", "Quản lý vị trí đang mở." }
            if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            if let Some(e) = error_val { div { class: "error", "{e}" } }
            div { style: "display:grid; grid-template-columns:2fr 1fr; gap:18px; margin-top:16px; align-items:start;",
                div {
                    for job in jobs_val {
                        div { class: "card", style: "max-width:none; margin-bottom:12px;",
                            div { style: "display:flex; justify-content:space-between; gap:10px;",
                                div { style: "font-weight:800;", "{job.title}" }
                                span { class: "badge badge-info", "{job.department.clone().unwrap_or_default()}" }
                            }
                            div { class: "hint", "Hạn: {fmt_date(job.deadline.clone())} · Ứng viên: {job.applications_count()}" }
                        }
                    }
                    if jobs_empty { div { class: "empty-state", div { class: "empty-state-title", "Chưa có tin" } } }
                }
                form { class: "card", style: "max-width:none;",
                    div { class: "card-title", style: "font-size:16px;", "Tạo tin mới" }
                    input { class: "input", style: "margin-top:10px;", placeholder: "Tiêu đề", value: "{title}", oninput: move |e| title.set(e.value()) }
                    input { class: "input", style: "margin-top:8px;", placeholder: "Phòng ban", value: "{department}", oninput: move |e| department.set(e.value()) }
                    input { class: "input", style: "margin-top:8px;", placeholder: "Lương min (VND)", r#type: "number", value: "{salary_min}", oninput: move |e| salary_min.set(e.value()) }
                    input { class: "input", style: "margin-top:8px;", placeholder: "Lương max (VND)", r#type: "number", value: "{salary_max}", oninput: move |e| salary_max.set(e.value()) }
                    textarea { class: "input", style: "margin-top:8px; min-height:90px;", placeholder: "Mô tả", value: "{description}", oninput: move |e| description.set(e.value()) }
                    input { class: "input", style: "margin-top:8px;", placeholder: "Headcount", r#type: "number", value: "{headcount}", oninput: move |e| headcount.set(e.value()) }
                    button { class: "btn btn-primary", style: "margin-top:12px; width:100%;", r#type: "button", onclick: create, "Tạo tin" }
                }
            }
        }
    }
}
