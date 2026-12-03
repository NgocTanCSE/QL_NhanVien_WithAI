use dioxus::prelude::*;

use crate::components::layout::PublicLayout;

#[component]
pub fn Cookies() -> Element {
    rsx! {
        PublicLayout {
            div { class: "container",
                h1 { class: "page-title", "Chính sách Cookies" }
                div { class: "card", style: "max-width:none;margin-top:18px;",
                    p { "Hệ thống dùng cookie để duy trì phiên đăng nhập (HttpOnly) và bảo vệ CSRF (XSRF-TOKEN)." }
                    p { "Cookie phiên không dùng cho quảng cáo và không chia sẻ cho bên thứ ba." }
                    p { "Bạn có thể xoá cookie trong trình duyệt; khi đó cần đăng nhập lại." }
                }
            }
        }
    }
}
