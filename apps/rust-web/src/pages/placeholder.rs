//! Placeholder page — dùng cho route chưa được port (R2-A3 port public/auth/portal,
//! dashboard core + HR/admin để cho round 3).

use dioxus::prelude::*;

use crate::router::Route;

/// Card trung tâm "Đang port" dùng chung cho mọi placeholder.
#[component]
pub fn Placeholder(name: String) -> Element {
    rsx! {
        div { class: "page",
            div { class: "center",
                div { class: "card",
                    div { class: "title", "Đang port — {name}" }
                    div { class: "subtitle",
                        "Trang này sẽ được port sang Dioxus ở round tiếp theo (xem tasks/plan-rust.md §4)."
                    }
                    div { class: "hint",
                        Link { to: Route::Home {}, "← Về trang chủ" }
                    }
                }
            }
        }
    }
}

/// Tạo trang placeholder cho route không tham số.
/// Gọi ở pages/mod.rs: `placeholder_page!(Dashboard, "Dashboard");`
/// NOTE: `pub fn` (không phải private) để router.rs `use crate::pages::*;` thấy component.
#[macro_export]
macro_rules! placeholder_page {
    ($name:ident, $label:literal) => {
        #[component]
        pub fn $name() -> dioxus::prelude::Element {
            rsx! { $crate::pages::placeholder::Placeholder { name: $label } }
        }
    };
    // Tạo trang placeholder cho route có tham số (vd `{ id: String }`).
    ($name:ident, $label:literal, $prop:ident) => {
        #[component]
        pub fn $name($prop: String) -> dioxus::prelude::Element {
            rsx! { $crate::pages::placeholder::Placeholder { name: format!("{} {}", $label, $prop) } }
        }
    };
}
