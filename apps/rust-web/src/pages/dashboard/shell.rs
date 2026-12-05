//! Dashboard shell — sidebar + topbar theo role (port dashboard-layout.tsx).
//! Nav đầy đủ theo vai trò: HR/ADMIN, INTERVIEWER, EMPLOYEE/CANDIDATE.

use std::rc::Rc;

use dioxus::prelude::*;
use serde_json::{json, Value};

use super::fmt_datetime;
use crate::api;
use crate::auth;
use crate::router::Route;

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

    let is_admin = role == "ADMIN";
    let is_hr = role == "HR" || is_admin;
    let is_interviewer = role == "INTERVIEWER" || is_hr;
    let is_employee = role == "EMPLOYEE" || role == "CANDIDATE";

    let mut nav: Vec<(&str, Route)> = vec![("Bảng điều khiển", Route::Dashboard {})];
    if is_hr {
        nav.extend([
            ("Pipeline", Route::Pipeline {}),
            ("Tin tuyển dụng", Route::DashboardJobs {}),
            ("Phỏng vấn", Route::Interviews {}),
            ("Đánh giá", Route::Evaluations {}),
            ("Báo cáo", Route::Reports {}),
            ("Workspace HR", Route::Hr {}),
            ("Nhân sự", Route::HrEmployees {}),
            ("Nghỉ phép", Route::HrLeaves {}),
            ("Onboarding", Route::HrOnboarding {}),
            ("Phiếu lương", Route::HrPayslips {}),
            ("Bảng lương", Route::PayslipsAdmin {}),
            ("Người dùng", Route::Users {}),
        ]);
    } else if is_interviewer {
        nav.extend([
            ("Phỏng vấn", Route::Interviews {}),
            ("Lịch của tôi", Route::Interviewer {}),
            ("Đánh giá", Route::Evaluations {}),
        ]);
    } else if is_employee {
        nav.extend([
            ("Việc làm của tôi", Route::MyApplications {}),
            ("Nghỉ phép", Route::EmployeeLeaves {}),
            ("Onboarding", Route::EmployeeOnboarding {}),
            ("Phiếu lương", Route::EmployeePayslips {}),
            ("Hồ sơ cá nhân", Route::EmployeeProfile {}),
        ]);
    }
    if is_admin {
        nav.extend([
            ("Quản trị", Route::Admin {}),
            ("Bài viết", Route::AdminPosts {}),
            ("Audit log", Route::AdminLogs {}),
        ]);
    }
    nav.push(("Cài đặt", Route::Settings {}));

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

    rsx! {
        div { class: "page dash-shell",
            aside {
                class: "dash-sidebar",
                style: "width:240px; min-height:100vh; border-right:1px solid var(--line); background:#08080a; padding:18px 12px; display:flex; flex-direction:column; gap:4px;",
                div { class: "dash-brand", style: "font-weight:900; letter-spacing:-0.02em; font-size:18px; margin:4px 10px 16px;",
                    span { style: "color:var(--accent);", "ATS" }
                    span { " Premium" }
                }
                for (label, route) in nav {
                    Link { to: route,
                        div { class: "nav-item dash-nav-item",
                            style: "display:flex; align-items:center; height:36px; padding:0 12px; border-radius:10px; color:var(--muted); font-size:13px; font-weight:600; transition:all 160ms;",
                            "{label}"
                        }
                    }
                }
            }
            div { class: "flex-1 dash-main", style: "min-width:0;",
                header {
                    class: "dash-topbar",
                    style: "display:flex; align-items:center; justify-content:space-between; padding:14px 26px; border-bottom:1px solid var(--line); background:rgba(11,11,12,.82); backdrop-filter:blur(10px); position:sticky; top:0; z-index:30;",
                    div { style: "font-size:12px; color:var(--muted); font-weight:700; letter-spacing:.06em; text-transform:uppercase;", "{role}" }
                    div { style: "display:flex; align-items:center; gap:14px;",
                        span { class: "dash-email", style: "font-size:13px; color:var(--muted);", "{email}" }
                        div { style: "position:relative;",
                            button { class: "btn btn-ghost", r#type: "button", onclick: move |_| notify_open.set(!notify_open()),
                                "🔔"
                                if unread_count > 0 { span { class: "badge badge-danger", style: "margin-left:6px;", "{unread_count}" } }
                            }
                            if notify_open() {
                                div { style: "position:fixed;inset:0;z-index:90;", onclick: move |_| notify_open.set(false) }
                                div { style: "position:absolute;right:0;top:calc(100% + 8px);width:340px;max-width:82vw;background:var(--surface-2);border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow);z-index:100;overflow:hidden;",
                                    div { style: "display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-bottom:1px solid var(--line);",
                                        span { style: "font-weight:800;font-size:13px;", "Thông báo" }
                                        button { class: "link-btn", r#type: "button", onclick: mark_all, "Đọc tất cả" }
                                    }
                                    div { style: "max-height:360px;overflow:auto;",
                                        if notifications.read().is_empty() {
                                            div { class: "hint", style: "padding:20px;text-align:center;", "Không có thông báo" }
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
                                                        style: if read { "padding:10px 12px;border-bottom:1px solid var(--line);cursor:pointer;" } else { "padding:10px 12px;border-bottom:1px solid var(--line);cursor:pointer;background:var(--accent-soft);" },
                                                        onclick: move |_| mark_one(id.clone()),
                                                        div { style: "font-weight:800;font-size:12px;", "{title}" }
                                                        div { class: "hint", "{msg}" }
                                                        div { class: "hint", style: "margin-top:2px;opacity:.7;", "{created}" }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        Link { to: Route::Home {}, style: "font-size:13px; font-weight:700; color:var(--accent);", "Trang chủ" }
                        button { class: "btn btn-ghost", onclick: logout, "Đăng xuất" }
                    }
                }
                main { class: "flex-1 dash-content", style: "padding:26px;", {children} }
            }
        }
    }
}
