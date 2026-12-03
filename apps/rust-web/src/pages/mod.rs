//! Pages — 4 page thật (home/jobs/job_detail/login) + module domain:
//! auth (8), portal (3), dashboard (10), hr/admin (15) — placeholder chờ port.
//! NotFound định nghĩa tại đây (catch-all /:..segments).

pub mod auth;
pub mod dashboard;
pub mod home;
pub mod hr;
pub mod job_detail;
pub mod jobs;
pub mod login;
pub mod placeholder;
pub mod portal;

pub use auth::*;
pub use dashboard::*;
pub use home::*;
pub use hr::*;
pub use job_detail::*;
pub use jobs::*;
pub use login::*;
pub use portal::*;

use dioxus::prelude::*;
use crate::pages::placeholder::Placeholder;

#[component]
pub fn NotFound(segments: Vec<String>) -> Element {
    rsx! {
        Placeholder { name: format!("Trang /{} không tồn tại", segments.join("/")) }
    }
}
