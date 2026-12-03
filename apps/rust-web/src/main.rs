//! ATS FE — Dioxus 0.6 (CSR/WASM) thay Next.js.
//! Scaffold: router 40 route (key routes có page thật, còn lại placeholder "Đang port").
//! API: same-origin (axum serve static); dev: trunk :8090 → API :8080.

use dioxus::prelude::*;
use gloo_net::http::Request;
use serde_json::{json, Value};

fn main() {
    dioxus::launch(App);
}

// ---------------- API client (port lib/api.ts) ----------------

fn api_base() -> String {
    let Some(win) = web_sys::window() else {
        return String::new();
    };
    let origin = win.location().origin().unwrap_or_default();
    // Dev: trunk serve ở 8090, API Rust ở 8080. Prod: axum serve static cùng origin.
    if origin.ends_with(":8090") {
        "http://localhost:8080".to_string()
    } else {
        origin
    }
}

fn xsrf_token() -> Option<String> {
    use wasm_bindgen::JsCast;
    let win = web_sys::window()?;
    let doc: web_sys::HtmlDocument = win.document()?.dyn_into().ok()?;
    let cookie = doc.cookie().ok()?;
    for part in cookie.split(';') {
        let part = part.trim();
        if let Some(v) = part.strip_prefix("XSRF-TOKEN=") {
            if !v.is_empty() {
                return Some(v.to_string());
            }
        }
    }
    None
}

async fn parse_response(res: gloo_net::http::Response) -> Result<Value, String> {
    let status = res.status();
    let value: Value = res
        .json()
        .await
        .map_err(|e| format!("Loi parse JSON: {e}"))?;
    if status == 401 {
        if let Some(win) = web_sys::window() {
            let _ = win.location().set_href("/login?unauthorized=1");
        }
    }
    if value.get("success").and_then(|v| v.as_bool()) == Some(true) {
        Ok(value.get("data").cloned().unwrap_or(Value::Null))
    } else {
        let msg = value
            .pointer("/error/message")
            .and_then(|m| m.as_str())
            .unwrap_or("Co loi xay ra")
            .to_string();
        Err(msg)
    }
}

async fn get_json(path: &str) -> Result<Value, String> {
    let url = format!("{}{}", api_base(), path);
    let mut req = Request::get(&url);
    if let Some(token) = xsrf_token() {
        req = req.header("x-xsrf-token", &token);
    }
    let res = req.send().await.map_err(|e| e.to_string())?;
    parse_response(res).await
}

async fn post_json(path: &str, body: &Value) -> Result<Value, String> {
    let url = format!("{}{}", api_base(), path);
    let mut req = Request::post(&url);
    if let Some(token) = xsrf_token() {
        req = req.header("x-xsrf-token", &token);
    }
    let req = req.json(body).map_err(|e| e.to_string())?;
    let res = req.send().await.map_err(|e| e.to_string())?;
    parse_response(res).await
}

// ---------------- Auth store (port use-auth.ts) ----------------

fn storage() -> Option<web_sys::Storage> {
    web_sys::window()?.local_storage().ok()?
}

fn store_user(user: &Value) {
    if let Some(s) = storage() {
        let _ = s.set_item("ats_user", &user.to_string());
    }
}

fn load_user() -> Option<Value> {
    let raw = storage()?.get_item("ats_user").ok()??;
    serde_json::from_str(&raw).ok()
}

fn clear_user() {
    if let Some(s) = storage() {
        let _ = s.remove_item("ats_user");
    }
}

// ---------------- Router (40 route) ----------------

#[derive(Clone, Routable, Debug, PartialEq)]
enum Route {
    #[route("/")]
    Home {},
    #[route("/login")]
    Login {},
    #[route("/jobs")]
    Jobs {},
    #[route("/jobs/:id")]
    JobDetail { id: String },
    #[route("/portal")]
    Portal {},
    #[route("/portal/test")]
    PortalTest {},
    #[route("/portal/status")]
    PortalStatus {},
    #[route("/dashboard")]
    Dashboard {},
    #[route("/dashboard/pipeline")]
    Pipeline {},
    #[route("/dashboard/pipeline/:id")]
    PipelineDetail { id: String },
    #[route("/dashboard/applications/:id")]
    ApplicationDetail { id: String },
    #[route("/dashboard/jobs")]
    DashboardJobs {},
    #[route("/dashboard/interviews")]
    Interviews {},
    #[route("/dashboard/evaluations")]
    Evaluations {},
    #[route("/dashboard/interviewer")]
    Interviewer {},
    #[route("/dashboard/my-applications")]
    MyApplications {},
    #[route("/dashboard/settings")]
    Settings {},
    #[route("/dashboard/hr")]
    Hr {},
    #[route("/dashboard/hr/employees")]
    HrEmployees {},
    #[route("/dashboard/hr/leaves")]
    HrLeaves {},
    #[route("/dashboard/hr/onboarding")]
    HrOnboarding {},
    #[route("/dashboard/hr/payslips")]
    HrPayslips {},
    #[route("/dashboard/payslips/admin")]
    PayslipsAdmin {},
    #[route("/dashboard/employee/leaves")]
    EmployeeLeaves {},
    #[route("/dashboard/employee/onboarding")]
    EmployeeOnboarding {},
    #[route("/dashboard/employee/payslips")]
    EmployeePayslips {},
    #[route("/dashboard/employee/profile")]
    EmployeeProfile {},
    #[route("/dashboard/reports")]
    Reports {},
    #[route("/dashboard/users")]
    Users {},
    #[route("/dashboard/admin")]
    Admin {},
    #[route("/dashboard/admin/posts")]
    AdminPosts {},
    #[route("/dashboard/admin/logs")]
    AdminLogs {},
    #[route("/verify-email")]
    VerifyEmail {},
    #[route("/auth/callback")]
    AuthCallback {},
    #[route("/auth/verify-pending")]
    VerifyPending {},
    #[route("/forgot-password")]
    ForgotPassword {},
    #[route("/reset-password")]
    ResetPassword {},
    #[route("/cookies")]
    Cookies {},
    #[route("/privacy")]
    Privacy {},
    #[route("/terms")]
    Terms {},
    #[route("/:..segments")]
    NotFound { segments: Vec<String> },
}

#[component]
fn App() -> Element {
    rsx! { Router::<Route> {} }
}

// ---------------- Shared UI ----------------

#[component]
fn Placeholder(name: String) -> Element {
    rsx! {
        div { class: "page",
            div { class: "center",
                div { class: "card",
                    div { class: "title", "Đang port — {name}" }
                    div { class: "subtitle",
                        "Trang này sẽ được port sang Dioxus ở round tiếp theo (xem tasks/plan-rust.md)."
                    }
                    div { class: "hint",
                        Link { to: Route::Home {}, "← Về trang chủ" }
                    }
                }
            }
        }
    }
}

// ---------------- Pages ----------------

#[component]
fn Home() -> Element {
    rsx! {
        div { class: "page",
            div { class: "center",
                div { class: "card",
                    div { class: "title", "ATS Recruitment Premium — Rust" }
                    div { class: "subtitle", "FE Dioxus (WASM) đang được port từ Next.js." }
                    div { class: "hint",
                        Link { to: Route::Jobs {}, "Việc làm" }
                        " · "
                        Link { to: Route::Login {}, "Đăng nhập" }
                        " · "
                        Link { to: Route::Dashboard {}, "Dashboard" }
                        " · "
                        Link { to: Route::Portal {}, "Portal" }
                    }
                }
            }
        }
    }
}

#[component]
fn Login() -> Element {
    let nav = use_navigator();
    let mut email = use_signal(|| "admin@ats.com".to_string());
    let mut password = use_signal(|| "password123".to_string());
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| false);

    let onsubmit = move |evt: FormEvent| {
        evt.prevent_default();
        let e = email.read().clone();
        let p = password.read().clone();
        error.set(None);
        loading.set(true);
        spawn(async move {
            let body = json!({ "email": e, "password": p });
            match post_json("/auth/login", &body).await {
                Ok(data) => {
                    if let Some(user) = data.get("user") {
                        store_user(user);
                    }
                    nav.push(Route::Dashboard {});
                }
                Err(msg) => error.set(Some(msg)),
            }
            loading.set(false);
        });
    };

    let google_login = move |_| {
        if let Some(win) = web_sys::window() {
            let _ = win
                .location()
                .set_href(&format!("{}/auth/google", api_base()));
        }
    };

    rsx! {
        div { class: "page",
            div { class: "center",
                form { class: "card", onsubmit,
                    div { class: "title", "Đăng nhập" }
                    div { class: "subtitle", "ATS Recruitment Premium (Rust)" }
                    label { class: "field",
                        span { class: "label", "Email" }
                        input {
                            class: "input",
                            r#type: "email",
                            value: "{email}",
                            oninput: move |e| email.set(e.value()),
                        }
                    }
                    label { class: "field",
                        span { class: "label", "Mật khẩu" }
                        input {
                            class: "input",
                            r#type: "password",
                            value: "{password}",
                            oninput: move |e| password.set(e.value()),
                        }
                    }
                    if let Some(msg) = error.read().clone() {
                        div { class: "error", "{msg}" }
                    }
                    button { class: "button", r#type: "submit", disabled: loading(), "Đăng nhập" }
                    button { class: "button secondary", r#type: "button", onclick: google_login, "Đăng nhập với Google" }
                    div { class: "hint", "Demo: admin@ats.com / password123" }
                }
            }
        }
    }
}

macro_rules! placeholder_page {
    ($name:ident, $label:literal) => {
        #[component]
        fn $name() -> Element {
            rsx! { Placeholder { name: $label } }
        }
    };
}

placeholder_page!(Jobs, "Jobs");
placeholder_page!(Portal, "Portal");
placeholder_page!(PortalTest, "Portal Test");
placeholder_page!(PortalStatus, "Portal Status");
placeholder_page!(Dashboard, "Dashboard");
placeholder_page!(Pipeline, "Pipeline");
placeholder_page!(DashboardJobs, "Dashboard Jobs");
placeholder_page!(Interviews, "Interviews");
placeholder_page!(Evaluations, "Evaluations");
placeholder_page!(Interviewer, "Interviewer");
placeholder_page!(MyApplications, "My Applications");
placeholder_page!(Settings, "Settings");
placeholder_page!(Hr, "HR");
placeholder_page!(HrEmployees, "HR Employees");
placeholder_page!(HrLeaves, "HR Leaves");
placeholder_page!(HrOnboarding, "HR Onboarding");
placeholder_page!(HrPayslips, "HR Payslips");
placeholder_page!(PayslipsAdmin, "Payslips Admin");
placeholder_page!(EmployeeLeaves, "Employee Leaves");
placeholder_page!(EmployeeOnboarding, "Employee Onboarding");
placeholder_page!(EmployeePayslips, "Employee Payslips");
placeholder_page!(EmployeeProfile, "Employee Profile");
placeholder_page!(Reports, "Reports");
placeholder_page!(Users, "Users");
placeholder_page!(Admin, "Admin");
placeholder_page!(AdminPosts, "Admin Posts");
placeholder_page!(AdminLogs, "Admin Logs");
placeholder_page!(VerifyEmail, "Verify Email");
placeholder_page!(AuthCallback, "Auth Callback");
placeholder_page!(VerifyPending, "Verify Pending");
placeholder_page!(ForgotPassword, "Forgot Password");
placeholder_page!(ResetPassword, "Reset Password");
placeholder_page!(Cookies, "Cookies");
placeholder_page!(Privacy, "Privacy");
placeholder_page!(Terms, "Terms");

#[component]
fn JobDetail(id: String) -> Element {
    rsx! { Placeholder { name: "Job Detail {id}" } }
}

#[component]
fn PipelineDetail(id: String) -> Element {
    rsx! { Placeholder { name: "Pipeline Detail {id}" } }
}

#[component]
fn ApplicationDetail(id: String) -> Element {
    rsx! { Placeholder { name: "Application Detail {id}" } }
}

#[component]
fn NotFound(segments: Vec<String>) -> Element {
    rsx! { Placeholder { name: "404 /{segments.join(\"/\")}" } }
}
