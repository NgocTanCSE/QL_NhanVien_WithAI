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

//! `/login` — port login page thật (từ scaffold ed555be, dùng lại api.rs mới):
//! form email/password → POST /auth/login → store_user → Route::Dashboard;
//! nút Google redirect `{api_base}/auth/google`; hiện lỗi; disabled khi loading.

use dioxus::prelude::*;
use serde_json::{json, Value};

use crate::api::{self, post_json};
use crate::auth;
use crate::components::toast::toast_ok;
use crate::components::ui::{BtnVariant, Button, Input};
use crate::router::Route;

#[component]
pub fn Login() -> Element {
    let nav = use_navigator();
    let mut email = use_signal(|| String::new());
    let mut password = use_signal(|| String::new());
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| false);

    let onsubmit = move |evt: FormEvent| {
        let e = email();
        let p = password();
        if e.trim().is_empty() || p.is_empty() {
            error.set(Some("Vui lòng nhập đủ email và mật khẩu".to_string()));
            return;
        }
        error.set(None);
        loading.set(true);
        let nav = nav.clone();
        spawn(async move {
            match post_json::<Value>("/auth/login", &json!({ "email": e, "password": p })).await {
                Ok(data) => {
                    if let Some(user) = data.get("user") {
                        auth::store_user(user);
                    }
                    toast_ok("Đăng nhập thành công!");
                    nav.push(Route::Dashboard {});
                }
                Err(err) => error.set(Some(err.message)),
            }
            loading.set(false);
        });
    };

    let google_login = move |_: MouseEvent| {
        if let Some(win) = web_sys::window() {
            let _ = win
                .location()
                .set_href(&format!("{}/auth/google", api::api_base()));
        }
    };

    rsx! {
        div { class: "page",
            div { class: "center",
                form { class: "card login-card", onsubmit,
                    div { class: "title", "Đăng nhập" }
                    div { class: "subtitle", "ATS Recruitment Premium — vào bảng điều khiển của bạn" }

                    Input {
                        label: Some("Email".to_string()),
                        r#type: "email",
                        placeholder: "ban@example.com",
                        value: email(),
                        onchange: move |e: FormEvent| email.set(e.value()),
                        autocomplete: "username",
                    }
                    Input {
                        label: Some("Mật khẩu".to_string()),
                        r#type: "password",
                        placeholder: "••••••••",
                        value: password(),
                        onchange: move |e: FormEvent| password.set(e.value()),
                        autocomplete: "current-password",
                    }
                    if let Some(msg) = error.read().clone() {
                        div { class: "error", "{msg}" }
                    }
                    div { class: "form-actions",
                        Button {
                            r#type: "submit",
                            disabled: loading(),
                            if loading() {
                                span { class: "spinner spinner-sm", aria_hidden: "true" }
                                "Đang đăng nhập..."
                            } else {
                                "Đăng nhập"
                            }
                        }
                        Button {
                            variant: BtnVariant::Secondary,
                            r#type: "button",
                            disabled: loading(),
                            onclick: google_login,
                            span { class: "btn-google-icon", "G" }
                            "Đăng nhập với Google"
                        }
                    }
                    div { class: "login-links",
                        Link { to: Route::ForgotPassword {}, "Quên mật khẩu?" }
                        Link { to: Route::Jobs {}, "Xem vị trí tuyển dụng" }
                    }
                }
            }
        }
    }
}
