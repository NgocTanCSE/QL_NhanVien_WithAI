use dioxus::prelude::*;
use serde_json::json;

use super::{DashboardShell, EvaluationInfo};
use crate::api;
use crate::components::toast::{toast_err, toast_ok};

#[component]
pub fn Evaluations() -> Element {
    let mut app_id = use_signal(String::new);
    let mut list = use_signal(|| None::<Vec<EvaluationInfo>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| false);

    let load = move |_| {
        let id = app_id.read().clone();
        if id.trim().is_empty() {
            error.set(Some("Nhập applicationId".into()));
            return;
        }
        loading.set(true);
        error.set(None);
        spawn(async move {
            match api::get_json::<Vec<EvaluationInfo>>(&format!("/evaluations/application/{id}"))
                .await
            {
                Ok(l) => list.set(Some(l)),
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    };

    let list_val = list.read().clone().unwrap_or_default();
    let list_empty = list_val.is_empty();
    let error_val = error.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Đánh giá phỏng vấn" }
            p { class: "page-subtitle", "Xem điểm đánh giá theo hồ sơ." }
            div { style: "display:flex; gap:10px; margin-top:14px; align-items:flex-end;",
                input { class: "input", style: "flex:1;", placeholder: "Application ID", value: "{app_id}", oninput: move |e| app_id.set(e.value()) }
                button { class: "btn btn-primary", onclick: load, "Tải đánh giá" }
            }
            if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            if let Some(e) = error_val { div { class: "error", "{e}" } }
            div { style: "margin-top:16px;",
                for ev in list_val {
                    div { class: "card", style: "max-width:none; margin-bottom:10px;",
                        div { style: "display:flex; justify-content:space-between;",
                            div { style: "font-weight:800;", "Điểm tổng: {ev.overall_score.unwrap_or(0.0)} / 5" }
                            span { class: if ev.is_passed { "badge badge-success" } else { "badge badge-danger" },
                                if ev.is_passed { "Đạt" } else { "Không đạt" }
                            }
                        }
                        div { class: "hint", "Kỹ năng: {ev.skills_score.unwrap_or(0.0)} · Thái độ: {ev.attitude_score.unwrap_or(0.0)} · Tiếng Anh: {ev.english_score.unwrap_or(0.0)}" }
                        if let Some(n) = ev.note.clone() { div { class: "hint", "{n}" } }
                    }
                }
                if list_empty { div { class: "empty-state", div { class: "empty-state-title", "Chưa có đánh giá" } } }
            }
        }
    }
}
