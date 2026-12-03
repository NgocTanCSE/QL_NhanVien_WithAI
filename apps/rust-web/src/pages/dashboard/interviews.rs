use dioxus::prelude::*;
use serde_json::json;

use super::{fmt_datetime, DashboardShell, InterviewInfo};
use crate::api;
use crate::components::toast::{toast_err, toast_ok};

#[component]
pub fn Interviews() -> Element {
    let mut list = use_signal(|| None::<Vec<InterviewInfo>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);

    use_future(move || {
        let mut list = list;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        async move {
            loading.set(true);
            match api::get_json::<serde_json::Value>("/interviews").await {
                Ok(v) => {
                    let items = v
                        .as_array()
                        .cloned()
                        .or_else(|| v.get("items").and_then(|i| i.as_array()).cloned())
                        .unwrap_or_default();
                    let parsed: Vec<InterviewInfo> = items
                        .into_iter()
                        .filter_map(|x| serde_json::from_value(x).ok())
                        .collect();
                    list.set(Some(parsed));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        }
    });

    let list_val = list.read().clone().unwrap_or_default();
    let list_empty = list_val.is_empty();
    let error_val = error.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Lịch phỏng vấn" }
            p { class: "page-subtitle", "Các buổi phỏng vấn đã lên lịch." }
            if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            if let Some(e) = error_val { div { class: "error", "{e}" } }
            div { style: "margin-top:16px;",
                for it in list_val {
                    div { class: "card", style: "max-width:none; margin-bottom:10px;",
                        div { style: "display:flex; justify-content:space-between; gap:10px;",
                            div { style: "font-weight:800;", "{it.title.clone().unwrap_or_default()}" }
                            span { class: "badge badge-info", "{it.status.clone().unwrap_or_default()}" }
                        }
                        div { class: "hint", "Thời gian: {fmt_datetime(it.scheduled_at.clone())}" }
                        div { class: "hint",
                            "Ứng viên: "
                            "{it.application.as_ref().and_then(|a| a.candidate.as_ref()).and_then(|c| c.full_name.clone()).unwrap_or_default()}"
                        }
                    }
                }
                if list_empty { div { class: "empty-state", div { class: "empty-state-title", "Chưa có lịch" } } }
            }
        }
    }
}
