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

use dioxus::prelude::*;

use crate::api;
use crate::auth;

#[component]
pub fn AuthCallback() -> Element {
    let mut message = use_signal(|| "Đang xác thực...".to_string());

    use_future(move || {
        let mut message = message;
        async move {
            let is_candidate = api::query_param("isCandidate").as_deref() == Some("true");
            match api::get_json::<serde_json::Value>("/auth/me").await {
                Ok(user) => {
                    auth::store_user(&user);
                    let target = if is_candidate
                        || user.get("role").and_then(|r| r.as_str()) == Some("CANDIDATE")
                    {
                        "/portal"
                    } else {
                        "/dashboard"
                    };
                    if let Some(win) = web_sys::window() {
                        let _ = win.location().set_href(target);
                    }
                }
                Err(_) => {
                    message.set(
                        "Phiên đăng nhập không hợp lệ, chuyển về trang đăng nhập...".to_string(),
                    );
                    if let Some(win) = web_sys::window() {
                        let _ = win.location().set_href("/login");
                    }
                }
            }
        }
    });

    rsx! {
        div { class: "page",
            div { class: "center",
                div { class: "card",
                    div { class: "title", "Đang xử lý đăng nhập" }
                    div { class: "hint", "{message}" }
                }
            }
        }
    }
}
