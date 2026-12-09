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
