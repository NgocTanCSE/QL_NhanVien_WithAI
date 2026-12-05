use dioxus::prelude::*;

use crate::api;
use crate::components::ui::{BtnVariant, Button, Input};
use crate::router::Route;

#[component]
pub fn ForgotPassword() -> Element {
    let mut email = use_signal(String::new);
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
            match api::post_json::<serde_json::Value>("/auth/forgot-password", &body).await {
                Ok(v) => message.set(Some(
                    v.get("message")
                        .and_then(|m| m.as_str())
                        .unwrap_or("Nếu email tồn tại, bạn sẽ nhận được liên kết đặt lại mật khẩu.")
                        .to_string(),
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
                    div { class: "title", "Quên mật khẩu" }
                    div { class: "subtitle", "Nhập email tài khoản để nhận liên kết đặt lại mật khẩu." }
                    Input {
                        label: Some("Email".to_string()),
                        r#type: "email".to_string(),
                        value: "{email}",
                        placeholder: "ban@example.com",
                        onchange: move |e: FormEvent| email.set(e.value()),
                    }
                    if let Some(m) = msg { div { class: "hint", "{m}" } }
                    div { class: "form-actions",
                        Button { variant: BtnVariant::Primary, disabled: loading(), onclick: submit,
                            if loading() {
                                span { class: "spinner spinner-sm", aria_hidden: "true" }
                                "Đang gửi..."
                            } else {
                                "Gửi liên kết"
                            }
                        }
                    }
                    div { class: "login-links", Link { to: Route::Login {}, "← Đăng nhập" } }
                }
            }
        }
    }
}
