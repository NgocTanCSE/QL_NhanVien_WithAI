use dioxus::prelude::*;

use crate::auth;
use crate::components::layout::PublicLayout;
use crate::router::Route;

#[component]
pub fn Portal() -> Element {
    let user = auth::load_user();
    let name = user
        .as_ref()
        .and_then(|u| u.get("email"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let is_candidate = user
        .as_ref()
        .and_then(|u| u.get("role"))
        .and_then(|v| v.as_str())
        .map(|r| r == "CANDIDATE")
        .unwrap_or(false);

    rsx! {
        PublicLayout {
            div { class: "container",
                h1 { class: "page-title", "Portal ứng viên" }
                p { class: "page-subtitle",
                    if !name.is_empty() {
                        "Xin chào {name} — theo dõi hồ sơ và bài kiểm tra tại đây."
                    } else {
                        "Nộp hồ sơ, kiểm tra trạng thái và làm bài kiểm tra năng lực."
                    }
                }
                div { class: "jobs-grid", style: "margin-top:22px;",
                    div { class: "card", style: "max-width:none;",
                        div { class: "card-title", "Việc làm đang mở" }
                        div { class: "card-description", "Xem và ứng tuyển các vị trí phù hợp." }
                        div { class: "login-links", Link { to: Route::Jobs {}, "Xem danh sách →" } }
                    }
                    div { class: "card", style: "max-width:none;",
                        div { class: "card-title", "Bài kiểm tra năng lực" }
                        div { class: "card-description", "Bài test được HR gửi kèm link, hoặc làm thử theo chủ đề." }
                        div { class: "login-links", Link { to: Route::PortalTest {}, "Vào làm bài →" } }
                    }
                    div { class: "card", style: "max-width:none;",
                        div { class: "card-title", "Tra cứu trạng thái" }
                        div { class: "card-description", "Kiểm tra trạng thái xác thực email và các đơn đã nộp." }
                        div { class: "login-links", Link { to: Route::PortalStatus {}, "Tra cứu →" } }
                    }
                }
                if !is_candidate {
                    div { class: "hint", style: "margin-top:18px;",
                        "Bạn chưa đăng nhập bằng tài khoản ứng viên. "
                        Link { to: Route::Login {}, "Đăng nhập / đăng ký" }
                    }
                }
            }
        }
    }
}
