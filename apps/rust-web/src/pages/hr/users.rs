//! Users — placeholder; agent port sẽ thay bằng page thật.
use dioxus::prelude::*;
use crate::pages::placeholder::Placeholder;

#[component]
pub fn Users() -> Element {
    rsx! { Placeholder { name: "Users" } }
}
