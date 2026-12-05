//! Trang 404 — thay cho placeholder "Đang port" cũ.
//! Route catch-all `/:..segments` (mọi path không khớp).

use dioxus::prelude::*;

use crate::components::layout::PublicLayout;
use crate::router::Route;

#[component]
pub fn NotFoundPage(path: String) -> Element {
    rsx! {
        PublicLayout {
            div { class: "container",
                div { class: "empty-state", style: "margin-top:40px;padding:64px 20px;",
                    div { style: "font-size:44px;font-weight:900;color:var(--accent);letter-spacing:-.04em;", "404" }
                    div { class: "empty-state-title", "Trang không tồn tại" }
                    div { class: "empty-state-sub", "Không tìm thấy đường dẫn /{path}." }
                    div { style: "margin-top:18px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;",
                        Link { to: Route::Home {}, class: "btn btn-primary", "Về trang chủ" }
                        Link { to: Route::Jobs {}, class: "btn btn-secondary", "Xem việc làm" }
                    }
                }
            }
        }
    }
}
