use dioxus::prelude::*;

use crate::components::layout::PublicLayout;

#[component]
pub fn Privacy() -> Element {
    rsx! {
        PublicLayout {
            div { class: "container",
                h1 { class: "page-title", "Chính sách Bảo mật" }
                div { class: "card", style: "max-width:none;margin-top:18px;",
                    p { "Chúng tôi thu thập thông tin ứng viên (họ tên, email, SĐT, CV) chỉ để phục vụ quy trình tuyển dụng." }
                    p { "Dữ liệu được truy cập theo phân quyền: ứng viên chỉ xem dữ liệu của mình; HR/Admin xem theo vai trò." }
                    p { "Liên hệ HR để yêu cầu chỉnh sửa hoặc xoá dữ liệu." }
                }
            }
        }
    }
}
