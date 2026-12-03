// Module tách để agent port song song — thay placeholder bằng page thật.
use dioxus::prelude::*;
use crate::pages::placeholder::Placeholder;

#[component]
pub fn Dashboard() -> Element {
    rsx! { Placeholder { name: "Dashboard" } }
}

#[component]
pub fn Pipeline() -> Element {
    rsx! { Placeholder { name: "Pipeline" } }
}

#[component]
pub fn PipelineDetail(id: String) -> Element {
    rsx! { Placeholder { name: format!("Pipeline Detail {}", id) } }
}

#[component]
pub fn ApplicationDetail(id: String) -> Element {
    rsx! { Placeholder { name: format!("Application Detail {}", id) } }
}

#[component]
pub fn DashboardJobs() -> Element {
    rsx! { Placeholder { name: "Dashboard Jobs" } }
}

#[component]
pub fn Interviews() -> Element {
    rsx! { Placeholder { name: "Interviews" } }
}

#[component]
pub fn Evaluations() -> Element {
    rsx! { Placeholder { name: "Evaluations" } }
}

#[component]
pub fn Interviewer() -> Element {
    rsx! { Placeholder { name: "Interviewer" } }
}

#[component]
pub fn MyApplications() -> Element {
    rsx! { Placeholder { name: "My Applications" } }
}

#[component]
pub fn Settings() -> Element {
    rsx! { Placeholder { name: "Settings" } }
}
