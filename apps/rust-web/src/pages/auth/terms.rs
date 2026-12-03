use dioxus::prelude::*;

use crate::components::layout::PublicLayout;

#[component]
pub fn Terms() -> Element {
    rsx! {
        PublicLayout {
            div { class: "container",
                h1 { class: "page-title", "Điều khoản Sử dụng" }
                div { class: "card", style: "max-width:none;margin-top:18px;",
                    p { "Khi sử dụng hệ thống, bạn đồng ý cung cấp thông tin chính xác và không lạm dụng dịch vụ." }
                    p { "Tài khoản ứng viên chỉ được dùng cho mục đích ứng tuyển; hành vi gian lận bài test sẽ bị huỷ kết quả." }
                    p { "Hệ thống có thể tạm ngừng để bảo trì, nâng cấp." }
                }
            }
        }
    }
}
