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
pub fn ResetPassword() -> Element {
    let token = api::query_param("token").unwrap_or_default();
    let mut new_password = use_signal(String::new);
    let mut confirm = use_signal(String::new);
    let mut message = use_signal(|| None::<String>);
    let mut done = use_signal(|| false);
    let mut loading = use_signal(|| false);

    let token_submit = token.clone();
    let submit = move |_| {
        let pw = new_password.read().clone();
        let cf = confirm.read().clone();
        if pw.len() < 6 {
            message.set(Some("Mật khẩu phải có ít nhất 6 ký tự".into()));
            return;
        }
        if pw != cf {
            message.set(Some("Mật khẩu xác nhận không khớp".into()));
            return;
        }
        if token_submit.is_empty() {
            message.set(Some("Thiếu token đặt lại mật khẩu".into()));
            return;
        }
        loading.set(true);
        message.set(None);
        let token_v = token_submit.clone();
        spawn(async move {
            let body = serde_json::json!({ "token": token_v, "newPassword": pw });
            match api::post_json::<serde_json::Value>("/auth/reset-password", &body).await {
                Ok(_) => {
                    done.set(true);
                    message.set(Some("Đặt lại mật khẩu thành công!".into()));
                }
                Err(e) => message.set(Some(e.message)),
            }
            loading.set(false);
        });
    };

    let msg = message.read().clone();
    rsx! {
        div { class: "page",
            div { class: "center",
                div { class: "card",
                    div { class: "title", "Đặt lại mật khẩu" }
                    if token.is_empty() {
                        div { class: "error", "Thiếu token trong liên kết. Hãy mở lại liên kết từ email." }
                    } else if done() {
                        if let Some(m) = msg { div { class: "hint", "{m}" } }
                        div { class: "login-links", Link { to: Route::Login {}, "Đăng nhập ngay →" } }
                    } else {
                        Input {
                            label: Some("Mật khẩu mới".to_string()),
                            r#type: "password".to_string(),
                            value: "{new_password}",
                            onchange: move |e: FormEvent| new_password.set(e.value()),
                        }
                        Input {
                            label: Some("Xác nhận mật khẩu".to_string()),
                            r#type: "password".to_string(),
                            value: "{confirm}",
                            onchange: move |e: FormEvent| confirm.set(e.value()),
                        }
                        if let Some(m) = msg { div { class: "error", "{m}" } }
                        div { class: "form-actions",
                            Button { variant: BtnVariant::Primary, disabled: loading(), onclick: submit,
                                if loading() {
                                    span { class: "spinner spinner-sm", aria_hidden: "true" }
                                    "Đang xử lý..."
                                } else {
                                    "Đổi mật khẩu"
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
