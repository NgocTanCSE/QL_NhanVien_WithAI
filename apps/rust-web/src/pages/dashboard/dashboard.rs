use dioxus::prelude::*;

use super::{DashboardShell, DashboardStats};
use crate::api;

#[component]
pub fn Dashboard() -> Element {
    let mut stats = use_signal(|| None::<DashboardStats>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);

    use_future(move || {
        let mut stats = stats;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        async move {
            loading.set(true);
            match api::get_json::<DashboardStats>("/reports/dashboard").await {
                Ok(s) => {
                    stats.set(Some(s));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        }
    });

    let stats_read = stats.read().clone();
    let error_read = error.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Bảng điều khiển" }
            p { class: "page-subtitle", "Tổng quan hoạt động tuyển dụng." }
            if loading() {
                div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải số liệu..." } }
            }
            if let Some(e) = error_read { div { class: "error", "{e}" } }
            if let Some(s) = stats_read {
                {
                    let cards = vec![
                        ("Tin tuyển dụng".to_string(), s.total_jobs.unwrap_or(0), "💼"),
                        ("Hồ sơ ứng tuyển".to_string(), s.total_applications.unwrap_or(0), "📝"),
                        ("Phỏng vấn sắp tới".to_string(), s.pending_interviews.unwrap_or(0), "📅"),
                        ("Người dùng".to_string(), s.total_users.unwrap_or(0), "👥"),
                    ];
                    rsx! {
                        div { style: "display:grid; grid-template-columns:repeat(auto-fit, minmax(190px,1fr)); gap:16px; margin-top:18px;",
                            for (title, value, icon) in cards {
                                div { class: "card", style: "max-width:none;",
                                    div { style: "font-size:22px;", "{icon}" }
                                    div { style: "font-size:32px; font-weight:900; letter-spacing:-0.03em; margin-top:6px;", "{value}" }
                                    div { class: "hint", style: "margin-top:2px;", "{title}" }
                                }
                            }
                        }
                    }
                }
            } else if !loading() {
                div { class: "empty-state", style: "margin-top:18px;",
                    div { class: "empty-state-title", "Chưa có số liệu" }
                    div { class: "empty-state-sub", "Đăng nhập bằng tài khoản HR/Admin để xem báo cáo." }
                    div { style: "margin-top:12px;", button { class: "btn btn-secondary", onclick: move |_| reload.set(reload() + 1), "Tải lại" } }
                }
            }
        }
    }
}
