//! Admin — placeholder; agent port sẽ thay bằng page thật.
use dioxus::prelude::*;
use crate::pages::placeholder::Placeholder;

#[component]
pub fn Admin() -> Element {
    rsx! { Placeholder { name: "Admin" } }
}
