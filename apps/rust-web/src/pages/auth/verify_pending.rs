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
pub fn VerifyPending() -> Element {
    let email_param = api::query_param("email").unwrap_or_default();
    let mut email = use_signal(|| email_param.clone());
    let mut message = use_signal(|| None::<String>);
    let mut loading = use_signal(|| false);

    let submit = move |_| {
        let email_v = email.read().clone();
        if email_v.trim().is_empty() {
            message.set(Some("Vui lòng nhập email".into()));
            return;
        }
        loading.set(true);
        message.set(None);
        spawn(async move {
            let body = serde_json::json!({ "email": email_v });
            match api::post_json::<serde_json::Value>("/candidates/send-verification", &body).await
            {
                Ok(_) => message.set(Some(
                    "Đã gửi lại email xác thực. Vui lòng kiểm tra hộp thư.".into(),
                )),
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
                    div { class: "title", "Chờ xác thực email" }
                    div { class: "subtitle", "Tài khoản của bạn cần xác thực email trước khi sử dụng đầy đủ tính năng." }
                    Input {
                        label: Some("Email".to_string()),
                        r#type: "email".to_string(),
                        value: "{email}",
                        onchange: move |e: FormEvent| email.set(e.value()),
                    }
                    if let Some(m) = msg { div { class: "hint", "{m}" } }
                    Button { variant: BtnVariant::Secondary, disabled: loading(), onclick: submit, "Gửi lại email xác thực" }
                    div { class: "login-links", Link { to: Route::Login {}, "Đăng nhập" } }
                }
            }
        }
    }
}
