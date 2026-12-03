// Module tách để agent port song song — thay placeholder bằng page thật.
use dioxus::prelude::*;
use crate::pages::placeholder::Placeholder;

#[component]
pub fn VerifyEmail() -> Element {
    rsx! { Placeholder { name: "Verify Email" } }
}

#[component]
pub fn ForgotPassword() -> Element {
    rsx! { Placeholder { name: "Forgot Password" } }
}

#[component]
pub fn ResetPassword() -> Element {
    rsx! { Placeholder { name: "Reset Password" } }
}

#[component]
pub fn AuthCallback() -> Element {
    rsx! { Placeholder { name: "Auth Callback" } }
}

#[component]
pub fn VerifyPending() -> Element {
    rsx! { Placeholder { name: "Verify Pending" } }
}

#[component]
pub fn Cookies() -> Element {
    rsx! { Placeholder { name: "Cookies" } }
}

#[component]
pub fn Privacy() -> Element {
    rsx! { Placeholder { name: "Chính sách Bảo mật" } }
}

#[component]
pub fn Terms() -> Element {
    rsx! { Placeholder { name: "Điều khoản Sử dụng" } }
}
