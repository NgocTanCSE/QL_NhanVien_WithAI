use dioxus::prelude::*;

use super::{current_role, DashboardShell, DashboardStats};
use crate::api;
use crate::router::Route;

#[component]
pub fn Dashboard() -> Element {
    let mut stats = use_signal(|| None::<DashboardStats>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);
    let role = current_role().unwrap_or_default();
    let is_hr = matches!(role.as_str(), "ADMIN" | "HR");

    use_effect(move || {
        let mut stats = stats;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        spawn(async move {
            if !is_hr {
                loading.set(false);
                return;
            }
            loading.set(true);
            match api::get_json::<DashboardStats>("/reports/dashboard").await {
                Ok(s) => {
                    stats.set(Some(s));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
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
            } else if !loading() && is_hr {
                div { class: "empty-state", style: "margin-top:18px;",
                    div { class: "empty-state-title", "Chưa có số liệu" }
                    div { class: "empty-state-sub", "Đăng nhập bằng tài khoản HR/Admin để xem báo cáo." }
                    div { style: "margin-top:12px;", button { class: "btn btn-secondary", onclick: move |_| reload.set(reload() + 1), "Tải lại" } }
                }
            }

            // ---------- Quick actions theo role ----------
            div { style: "margin-top:22px;",
                div { class: "card-title", style: "font-size:16px;", "Truy cập nhanh" }
                div { style: "display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-top:10px;",
                    if is_hr {
                        Link { to: Route::DashboardJobs {}, class: "card", style: "max-width:none;text-decoration:none;color:inherit;", div { style: "font-size:20px;", "💼" } div { style: "font-weight:800;margin-top:4px;", "Tin tuyển dụng" } div { class: "hint", "Đăng và quản lý tin" } }
                        Link { to: Route::Pipeline {}, class: "card", style: "max-width:none;text-decoration:none;color:inherit;", div { style: "font-size:20px;", "🧭" } div { style: "font-weight:800;margin-top:4px;", "Pipeline" } div { class: "hint", "Theo dõi ứng viên" } }
                        Link { to: Route::Interviews {}, class: "card", style: "max-width:none;text-decoration:none;color:inherit;", div { style: "font-size:20px;", "📅" } div { style: "font-weight:800;margin-top:4px;", "Lịch phỏng vấn" } div { class: "hint", "Sắp xếp & quản lý" } }
                        Link { to: Route::HrLeaves {}, class: "card", style: "max-width:none;text-decoration:none;color:inherit;", div { style: "font-size:20px;", "🌿" } div { style: "font-weight:800;margin-top:4px;", "Duyệt nghỉ phép" } div { class: "hint", "Đơn từ nhân viên" } }
                        if matches!(role.as_str(), "ADMIN") {
                            Link { to: Route::Users {}, class: "card", style: "max-width:none;text-decoration:none;color:inherit;", div { style: "font-size:20px;", "👥" } div { style: "font-weight:800;margin-top:4px;", "Người dùng" } div { class: "hint", "Tài khoản & vai trò" } }
                        }
                    } else {
                        Link { to: Route::MyApplications {}, class: "card", style: "max-width:none;text-decoration:none;color:inherit;", div { style: "font-size:20px;", "📄" } div { style: "font-weight:800;margin-top:4px;", "Việc làm của tôi" } div { class: "hint", "Theo dõi đơn ứng tuyển" } }
                        Link { to: Route::Jobs {}, class: "card", style: "max-width:none;text-decoration:none;color:inherit;", div { style: "font-size:20px;", "🔎" } div { style: "font-weight:800;margin-top:4px;", "Tìm việc làm" } div { class: "hint", "Vị trí đang mở" } }
                        Link { to: Route::EmployeeLeaves {}, class: "card", style: "max-width:none;text-decoration:none;color:inherit;", div { style: "font-size:20px;", "🌿" } div { style: "font-weight:800;margin-top:4px;", "Nghỉ phép" } div { class: "hint", "Tạo đơn & xem số dư" } }
                        Link { to: Route::EmployeePayslips {}, class: "card", style: "max-width:none;text-decoration:none;color:inherit;", div { style: "font-size:20px;", "💳" } div { style: "font-weight:800;margin-top:4px;", "Phiếu lương" } div { class: "hint", "Xem và tải PDF" } }
                        Link { to: Route::EmployeeProfile {}, class: "card", style: "max-width:none;text-decoration:none;color:inherit;", div { style: "font-size:20px;", "👤" } div { style: "font-weight:800;margin-top:4px;", "Hồ sơ cá nhân" } div { class: "hint", "Cập nhật thông tin" } }
                    }
                    Link { to: Route::Settings {}, class: "card", style: "max-width:none;text-decoration:none;color:inherit;", div { style: "font-size:20px;", "⚙️" } div { style: "font-weight:800;margin-top:4px;", "Cài đặt" } div { class: "hint", "Tài khoản & bảo mật" } }
                }
            }
        }
    }
}
