//! Dashboard shell — sidebar + topbar theo role (port dashboard-layout.tsx, bản gọn).

use dioxus::prelude::*;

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

    let nav = [
        ("Bảng điều khiển", Route::Dashboard {}),
        ("Pipeline", Route::Pipeline {}),
        ("Tin tuyển dụng", Route::DashboardJobs {}),
        ("Phỏng vấn", Route::Interviews {}),
        ("Đánh giá", Route::Evaluations {}),
        ("Báo cáo", Route::Reports {}),
        ("Nhân sự", Route::HrEmployees {}),
        ("Nghỉ phép", Route::HrLeaves {}),
        ("Phiếu lương", Route::HrPayslips {}),
        ("Người dùng", Route::Users {}),
    ];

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
                        Link { to: Route::Home {}, style: "font-size:13px; font-weight:700; color:var(--accent);", "Trang chủ" }
                        button { class: "btn btn-ghost", onclick: logout, "Đăng xuất" }
                    }
                }
                main { class: "flex-1 dash-content", style: "padding:26px;", {children} }
            }
        }
    }
}
