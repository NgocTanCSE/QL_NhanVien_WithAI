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
use crate::components::ui::{BtnVariant, Button, Input};
use crate::router::Route;

#[component]
pub fn VerifyEmail() -> Element {
    let mut message = use_signal(|| None::<String>);
    let mut success = use_signal(|| false);
    let mut token_input = use_signal(String::new);
    let mut loading = use_signal(|| false);

    use_future(move || {
        let mut message = message;
        let mut success = success;
        async move {
            let Some(token) = api::query_param("token") else {
                return;
            };
            if token.is_empty() {
                message.set(Some("Token không hợp lệ".into()));
                return;
            }
            match api::get_json::<serde_json::Value>(&format!("/auth/verify-email?token={token}"))
                .await
            {
                Ok(v) => {
                    success.set(true);
                    message.set(Some(
                        v.get("message")
                            .and_then(|m| m.as_str())
                            .unwrap_or("Xác thực email thành công!")
                            .to_string(),
                    ));
                }
                Err(e) => message.set(Some(e.message)),
            }
        }
    });

    let submit = move |_| {
        let token = token_input.read().clone();
        if token.trim().is_empty() {
            message.set(Some("Vui lòng nhập token".into()));
            return;
        }
        message.set(None);
        loading.set(true);
        spawn(async move {
            match api::get_json::<serde_json::Value>(&format!("/auth/verify-email?token={token}"))
                .await
            {
                Ok(v) => {
                    success.set(true);
                    message.set(Some(
                        v.get("message")
                            .and_then(|m| m.as_str())
                            .unwrap_or("Xác thực email thành công!")
                            .to_string(),
                    ));
                }
                Err(e) => message.set(Some(e.message)),
            }
            loading.set(false);
        });
    };

    let msg = message.read().clone();
    let is_ok = success();

    rsx! {
        div { class: "page",
            div { class: "center",
                div { class: "card",
                    div { class: "title", "Xác thực email" }
                    div { class: "subtitle", "Xác nhận email để kích hoạt tài khoản ứng viên." }
                    if let Some(m) = msg {
                        div { class: if is_ok { "hint" } else { "error" }, "{m}" }
                    }
                    if !is_ok {
                        Input {
                            label: Some("Token xác thực".to_string()),
                            value: "{token_input}",
                            placeholder: "Dán token trong email",
                            onchange: move |e: FormEvent| token_input.set(e.value()),
                        }
                        div { class: "form-actions",
                            Button { variant: BtnVariant::Primary, disabled: loading(), onclick: submit,
                                if loading() {
                                    span { class: "spinner spinner-sm", aria_hidden: "true" }
                                    "Đang xác thực..."
                                } else {
                                    "Xác thực"
                                }
                            }
                        }
                    }
                    div { class: "login-links",
                        Link { to: Route::Login {}, "Đăng nhập" }
                        Link { to: Route::Home {}, "Trang chủ" }
                    }
                }
            }
        }
    }
}
