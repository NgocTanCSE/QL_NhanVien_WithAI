// Module tách để agent port song song — thay placeholder bằng page thật.
use dioxus::prelude::*;
use crate::pages::placeholder::Placeholder;

#[component]
pub fn Portal() -> Element {
    rsx! { Placeholder { name: "Portal" } }
}

#[component]
pub fn PortalTest() -> Element {
    rsx! { Placeholder { name: "Portal Test" } }
}

#[component]
pub fn PortalStatus() -> Element {
    rsx! { Placeholder { name: "Portal Status" } }
}
