// Module tách để agent port song song — thay placeholder bằng page thật.
use dioxus::prelude::*;
use crate::pages::placeholder::Placeholder;

#[component]
pub fn Hr() -> Element {
    rsx! { Placeholder { name: "HR" } }
}

#[component]
pub fn HrEmployees() -> Element {
    rsx! { Placeholder { name: "HR Employees" } }
}

#[component]
pub fn HrLeaves() -> Element {
    rsx! { Placeholder { name: "HR Leaves" } }
}

#[component]
pub fn HrOnboarding() -> Element {
    rsx! { Placeholder { name: "HR Onboarding" } }
}

#[component]
pub fn HrPayslips() -> Element {
    rsx! { Placeholder { name: "HR Payslips" } }
}

#[component]
pub fn PayslipsAdmin() -> Element {
    rsx! { Placeholder { name: "Payslips Admin" } }
}

#[component]
pub fn EmployeeLeaves() -> Element {
    rsx! { Placeholder { name: "Employee Leaves" } }
}

#[component]
pub fn EmployeeOnboarding() -> Element {
    rsx! { Placeholder { name: "Employee Onboarding" } }
}

#[component]
pub fn EmployeePayslips() -> Element {
    rsx! { Placeholder { name: "Employee Payslips" } }
}

#[component]
pub fn EmployeeProfile() -> Element {
    rsx! { Placeholder { name: "Employee Profile" } }
}

#[component]
pub fn Reports() -> Element {
    rsx! { Placeholder { name: "Reports" } }
}

#[component]
pub fn Users() -> Element {
    rsx! { Placeholder { name: "Users" } }
}

#[component]
pub fn Admin() -> Element {
    rsx! { Placeholder { name: "Admin" } }
}

#[component]
pub fn AdminPosts() -> Element {
    rsx! { Placeholder { name: "Admin Posts" } }
}

#[component]
pub fn AdminLogs() -> Element {
    rsx! { Placeholder { name: "Admin Logs" } }
}
