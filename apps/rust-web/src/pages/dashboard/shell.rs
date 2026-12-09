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

//! Dashboard shell — sidebar + topbar theo role (port dashboard-layout.tsx).
//! Nav nhóm theo vai trò, icon line SVG, user card ở chân sidebar.
//! Responsive: ≤900px sidebar thành thanh nav ngang cuộn trong khung.

use std::rc::Rc;

use dioxus::prelude::*;
use serde_json::{json, Value};

use super::fmt_datetime;
use crate::api;
use crate::auth;
use crate::components::icon::Icon;
use crate::components::layout::Logo;
use crate::router::Route;

fn role_label(role: &str) -> &'static str {
    match role {
        "ADMIN" => "Quản trị viên",
        "HR" => "Nhân sự",
        "INTERVIEWER" => "Người phỏng vấn",
        "EMPLOYEE" => "Nhân viên",
        "CANDIDATE" => "Ứng viên",
        _ => "Thành viên",
    }
}

/// Nhãn ngắn hiển thị ở topbar. Khớp prefix dài trước để tránh nhầm.
fn page_label(path: &str) -> &'static str {
    if path.starts_with("/dashboard/hr/employees") {
        "Nhân sự"
    } else if path.starts_with("/dashboard/hr/leaves") {
        "Nghỉ phép"
    } else if path.starts_with("/dashboard/hr/onboarding") {
        "Onboarding"
    } else if path.starts_with("/dashboard/hr/payslips") {
        "Phiếu lương"
    } else if path.starts_with("/dashboard/hr") {
        "Workspace HR"
    } else if path.starts_with("/dashboard/payslips/admin") {
        "Bảng lương"
    } else if path.starts_with("/dashboard/pipeline") {
        "Pipeline"
    } else if path.starts_with("/dashboard/jobs") {
        "Tin tuyển dụng"
    } else if path.starts_with("/dashboard/applications") {
        "Chi tiết hồ sơ"
    } else if path.starts_with("/dashboard/interviews") {
        "Phỏng vấn"
    } else if path.starts_with("/dashboard/evaluations") {
        "Đánh giá"
    } else if path.starts_with("/dashboard/interviewer") {
        "Lịch của tôi"
    } else if path.starts_with("/dashboard/reports") {
        "Báo cáo"
    } else if path.starts_with("/dashboard/users") {
        "Người dùng"
    } else if path.starts_with("/dashboard/admin/posts") {
        "Bài viết"
    } else if path.starts_with("/dashboard/admin/logs") {
        "Audit log"
    } else if path.starts_with("/dashboard/admin") {
        "Quản trị"
    } else if path.starts_with("/dashboard/settings") {
        "Cài đặt"
    } else if path.starts_with("/dashboard/my-applications") {
        "Việc làm của tôi"
    } else if path.starts_with("/dashboard/employee/leaves") {
        "Nghỉ phép"
    } else if path.starts_with("/dashboard/employee/onboarding") {
        "Onboarding"
    } else if path.starts_with("/dashboard/employee/payslips") {
        "Phiếu lương"
    } else if path.starts_with("/dashboard/employee/profile") {
        "Hồ sơ cá nhân"
    } else {
        "Bảng điều khiển"
    }
}

#[component]
pub fn DashboardShell(children: Element) -> Element {
    let user = auth::load_user();
    let email = user
        .as_ref()
        .and_then(|u| u.get("email"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let role = user
        .as_ref()
        .and_then(|u| u.get("role"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let full_name = user
        .as_ref()
        .and_then(|u| u.get("fullName").or_else(|| u.get("full_name")))
        .and_then(|v| v.as_str())
        .filter(|v| !v.is_empty())
        .map(str::to_string)
        .unwrap_or_else(|| email.split('@').next().unwrap_or("Người dùng").to_string());

    let is_admin = role == "ADMIN";
    let is_hr = role == "HR" || is_admin;
    let is_interviewer = role == "INTERVIEWER" || is_hr;
    let is_employee = role == "EMPLOYEE" || role == "CANDIDATE";

    // ---- Nav theo nhóm ----
    let mut groups: Vec<(&str, Vec<(&str, &str, Route)>)> = Vec::new();
    groups.push((
        "Tổng quan",
        vec![("Bảng điều khiển", "dashboard", Route::Dashboard {})],
    ));

    let mut work: Vec<(&str, &str, Route)> = Vec::new();
    if is_hr {
        work.extend([
            ("Pipeline", "kanban", Route::Pipeline {}),
            ("Tin tuyển dụng", "briefcase", Route::DashboardJobs {}),
            ("Phỏng vấn", "calendar", Route::Interviews {}),
            ("Đánh giá", "clipboard-check", Route::Evaluations {}),
            ("Báo cáo", "chart", Route::Reports {}),
        ]);
    } else if is_interviewer {
        work.extend([
            ("Phỏng vấn", "calendar", Route::Interviews {}),
            ("Lịch của tôi", "clock", Route::Interviewer {}),
            ("Đánh giá", "clipboard-check", Route::Evaluations {}),
        ]);
    } else if is_employee {
        work.extend([
            ("Việc làm của tôi", "briefcase", Route::MyApplications {}),
            ("Nghỉ phép", "leaf", Route::EmployeeLeaves {}),
            ("Onboarding", "id-card", Route::EmployeeOnboarding {}),
            ("Phiếu lương", "wallet", Route::EmployeePayslips {}),
            ("Hồ sơ cá nhân", "user", Route::EmployeeProfile {}),
        ]);
    }
    if !work.is_empty() {
        groups.push(("Công việc", work));
    }

    if is_hr {
        groups.push((
            "Nhân sự",
            vec![
                ("Workspace HR", "sparkles", Route::Hr {}),
                ("Nhân sự", "users", Route::HrEmployees {}),
                ("Nghỉ phép", "leaf", Route::HrLeaves {}),
                ("Onboarding", "id-card", Route::HrOnboarding {}),
                ("Phiếu lương", "wallet", Route::HrPayslips {}),
                ("Bảng lương", "credit-card", Route::PayslipsAdmin {}),
            ],
        ));
    }

    if is_admin {
        groups.push((
            "Hệ thống",
            vec![
                ("Người dùng", "user", Route::Users {}),
                ("Quản trị", "shield", Route::Admin {}),
                ("Bài viết", "file-text", Route::AdminPosts {}),
                ("Audit log", "history", Route::AdminLogs {}),
            ],
        ));
    }

    groups.push(("Khác", vec![("Cài đặt", "settings", Route::Settings {})]));

    // ---- Thông báo ----
    let mut notifications = use_signal(Vec::<Value>::new);
    let mut notify_open = use_signal(|| false);
    use_future(move || {
        let mut notifications = notifications;
        async move {
            if let Ok(list) = api::get_json::<Vec<Value>>("/notifications").await {
                notifications.set(list);
            }
        }
    });

    let mark_all = move |_| {
        spawn(async move {
            let _ = api::put_json::<Value>("/notifications/mark-all-read", &json!({})).await;
            if let Ok(list) = api::get_json::<Vec<Value>>("/notifications").await {
                notifications.set(list);
            }
        });
    };
    let mark_one: Rc<dyn Fn(String)> = {
        let notifications = notifications;
        Rc::new(move |id: String| {
            let mut notifications = notifications;
            spawn(async move {
                let _ =
                    api::put_json::<Value>(&format!("/notifications/{id}/read"), &json!({})).await;
                if let Ok(list) = api::get_json::<Vec<Value>>("/notifications").await {
                    notifications.set(list);
                }
            });
        })
    };

    let logout = move |_| {
        spawn(async move {
            let _ =
                crate::api::post_json::<serde_json::Value>("/auth/logout", &serde_json::json!({}))
                    .await;
            auth::clear_user();
            if let Some(win) = web_sys::window() {
                let _ = win.location().set_href("/login");
            }
        });
    };

    let unread_count = notifications
        .read()
        .iter()
        .filter(|n| {
            !n.get("isRead")
                .or_else(|| n.get("is_read"))
                .and_then(|v| v.as_bool())
                .unwrap_or(false)
        })
        .count();

    let initial = email
        .chars()
        .next()
        .unwrap_or('U')
        .to_string()
        .to_uppercase();
    let role_text = role_label(&role);
    let path = web_sys::window()
        .and_then(|w| w.location().pathname().ok())
        .unwrap_or_default();
    let section = page_label(&path);
    let now = js_sys::Date::new_0();
    let weekday = match now.get_day() {
        0 => "CN",
        1 => "T2",
        2 => "T3",
        3 => "T4",
        4 => "T5",
        5 => "T6",
        _ => "T7",
    };
    let today = format!(
        "{weekday}, {:02}/{:02}/{}",
        now.get_date(),
        now.get_month() + 1,
        now.get_full_year()
    );

    rsx! {
        div { class: "page dash-shell",
            aside { class: "dash-sidebar",
                Link { to: Route::Dashboard {}, class: "side-brand",
                    Logo {}
                    span { class: "side-brand-tag", "v1.0" }
                }

                nav { class: "side-nav",
                    for (group, items) in groups {
                        div { class: "side-group",
                            div { class: "side-group-label", "{group}" }
                            for (label, icon, route) in items {
                                Link {
                                    to: route,
                                    class: "side-link",
                                    active_class: "active",
                                    Icon { name: icon, class: "icon side-link-icon" }
                                    span { class: "side-link-label", "{label}" }
                                    span { class: "side-link-glow" }
                                }
                            }
                        }
                    }
                }

                div { class: "side-foot",
                    div { class: "side-user",
                        div { class: "avatar side-avatar", "{initial}" }
                        div { class: "side-user-meta",
                            div { class: "side-user-name", "{full_name}" }
                            div { class: "side-user-mail", "{email}" }
                        }
                        button {
                            class: "icon-btn side-logout",
                            r#type: "button",
                            title: "Đăng xuất",
                            aria_label: "Đăng xuất",
                            onclick: logout,
                            Icon { name: "logout" }
                        }
                    }
                    div { class: "side-foot-note",
                        span { class: "live-dot" }
                        "Hệ thống đang trực tuyến"
                    }
                }
            }

            div { class: "flex-1 dash-main",
                header { class: "dash-topbar",
                    div { class: "topbar-context",
                        span { class: "topbar-kicker", "Không gian làm việc" }
                        div { class: "topbar-title",
                            Icon { name: "activity", class: "icon topbar-title-icon" }
                            span { "{section}" }
                        }
                    }
                    div { class: "topbar-right",
                        span { class: "live-pill",
                            span { class: "live-dot" }
                            "Trực tuyến"
                        }
                        span { class: "topbar-date", "{today}" }
                        Link {
                            to: Route::Home {},
                            class: "icon-btn",
                            title: "Trang chủ",
                            aria_label: "Trang chủ",
                            Icon { name: "home" }
                        }
                        div { class: "notif-wrap",
                            button {
                                class: "icon-btn notif-btn",
                                r#type: "button",
                                title: "Thông báo",
                                aria_label: "Thông báo",
                                onclick: move |_| notify_open.set(!notify_open()),
                                Icon { name: "bell" }
                                if unread_count > 0 {
                                    span { class: "notif-count", "{unread_count}" }
                                }
                            }
                            if notify_open() {
                                div { class: "notif-scrim", onclick: move |_| notify_open.set(false) }
                                div { class: "notif-pop",
                                    div { class: "notif-head",
                                        div {
                                            div { class: "notif-title", "Thông báo" }
                                            div { class: "notif-sub", "Cập nhật mới nhất từ hệ thống" }
                                        }
                                        button { class: "link-btn", r#type: "button", onclick: mark_all, "Đọc tất cả" }
                                    }
                                    div { class: "notif-list",
                                        if notifications.read().is_empty() {
                                            div { class: "notif-empty",
                                                Icon { name: "bell", class: "icon notif-empty-icon" }
                                                div { "Không có thông báo" }
                                            }
                                        }
                                        for n in notifications.read().iter() {
                                            {
                                                let id = n.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                                let title = n.get("title").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                                let msg = n.get("message").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                                let read = n.get("isRead").or_else(|| n.get("is_read")).and_then(|v| v.as_bool()).unwrap_or(false);
                                                let created = fmt_datetime(n.get("createdAt").or_else(|| n.get("created_at")).and_then(|v| v.as_str()).map(str::to_string));
                                                let mark_one = mark_one.clone();
                                                let key_id = id.clone();
                                                rsx! {
                                                    div {
                                                        key: "{key_id}",
                                                        class: if read { "notif-item" } else { "notif-item unread" },
                                                        onclick: move |_| mark_one(id.clone()),
                                                        div { class: "notif-item-dot" }
                                                        div { class: "notif-item-body",
                                                            div { class: "notif-item-title", "{title}" }
                                                            div { class: "notif-item-msg", "{msg}" }
                                                            div { class: "notif-item-time", "{created}" }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        Link { to: Route::Settings {}, class: "topbar-user",
                            div { class: "avatar topbar-avatar", "{initial}" }
                            div { class: "topbar-user-meta",
                                div { class: "topbar-user-name", "{full_name}" }
                                div { class: "topbar-user-role", "{role_text}" }
                            }
                        }
                        button {
                            class: "icon-btn topbar-logout",
                            r#type: "button",
                            title: "Đăng xuất",
                            aria_label: "Đăng xuất",
                            onclick: logout,
                            Icon { name: "logout" }
                        }
                    }
                }
                main { class: "flex-1 dash-content", {children} }
            }
        }
    }
}
