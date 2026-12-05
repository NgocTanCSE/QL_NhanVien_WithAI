use dioxus::prelude::*;

use super::{fmt_date, ApplicationSummary, DashboardShell};
use crate::api;
use crate::router::Route;

const STAGES: [&str; 7] = [
    "NEW",
    "SCREENING",
    "REVIEWING",
    "INTERVIEW",
    "OFFER",
    "HIRED",
    "REJECTED",
];

#[component]
pub fn Pipeline() -> Element {
    let mut apps = use_signal(|| None::<Vec<ApplicationSummary>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut filter = use_signal(|| "ALL".to_string());

    use_future(move || {
        let mut apps = apps;
        let mut error = error;
        let mut loading = loading;
        async move {
            match api::get_json::<Vec<ApplicationSummary>>("/applications").await {
                Ok(list) => apps.set(Some(list)),
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        }
    });

    let apps_val = apps.read().clone().unwrap_or_default();
    let error_val = error.read().clone();
    let filter_val = filter.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Pipeline tuyển dụng" }
            p { class: "page-subtitle", "Hồ sơ theo từng vòng." }
            if loading() {
                div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } }
            }
            if let Some(e) = error_val { div { class: "error", "{e}" } }
            div { style: "display:flex; gap:8px; flex-wrap:wrap; margin:16px 0;",
                {
                    let all_active = filter_val == "ALL";
                    let all_bg = if all_active { "var(--accent)" } else { "transparent" };
                    let all_fg = if all_active { "#0b0b0c" } else { "var(--muted)" };
                    rsx! {
                        button {
                            class: "btn",
                            style: "height:34px; padding:0 14px; border:1px solid var(--line); background:{all_bg}; color:{all_fg};",
                            onclick: move |_| filter.set("ALL".to_string()),
                            "Tất cả ({apps_val.len()})"
                        }
                    }
                }
                for stage in STAGES {
                    {
                        let active = filter_val == stage;
                        let count = apps_val.iter().filter(|a| a.status.as_deref() == Some(stage)).count();
                        let bg = if active { "var(--accent)" } else { "transparent" };
                        let fg = if active { "#0b0b0c" } else { "var(--muted)" };
                        rsx! {
                            button {
                                class: "btn",
                                style: "height:34px; padding:0 14px; border:1px solid var(--line); background:{bg}; color:{fg};",
                                onclick: move |_| filter.set(stage.to_string()),
                                "{stage} ({count})"
                            }
                        }
                    }
                }
            }
            div { style: "display:grid; grid-template-columns:repeat(auto-fit, minmax(240px,1fr)); gap:14px;",
                for app in apps_val.iter() {
                    if filter_val == "ALL" || app.status.as_deref() == Some(filter_val.as_str()) {
                        div { class: "card", style: "max-width:none;",
                            div { style: "display:flex; justify-content:space-between; align-items:center; gap:8px;",
                                div { style: "font-weight:800; font-size:14px;",
                                    "{app.candidate.as_ref().and_then(|c| c.full_name.clone()).unwrap_or_default()}"
                                }
                                span { class: "badge badge-info", "{app.status.clone().unwrap_or_default()}" }
                            }
                            div { class: "hint",
                                "{app.job.as_ref().and_then(|j| j.title.clone()).unwrap_or_default()}"
                            }
                            div { class: "hint", "Nộp: {fmt_date(app.applied_at.clone().or(app.created_at.clone()))}" }
                            if let Some(score) = app.ai_matching_score {
                                div { class: "badge badge-success", style: "margin-top:8px;", "AI {score:.0}%" }
                            }
                            div { style: "margin-top:10px;",
                                Link { to: Route::ApplicationDetail { id: app.id.clone() },
                                    style: "color:var(--accent); font-weight:800; font-size:13px;", "Xem chi tiết →"
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
