//! Pages — đủ 40 route: public/auth (13), portal (3), dashboard core (10),
//! HR/admin (14) + catch-all 404. Không còn trang placeholder.

pub mod auth;
pub mod dashboard;
pub mod home;
pub mod hr;
pub mod job_detail;
pub mod jobs;
pub mod login;
pub mod not_found;
pub mod portal;

pub use auth::*;
pub use dashboard::*;
pub use home::*;
pub use hr::*;
pub use job_detail::*;
pub use jobs::*;
pub use login::*;
pub use portal::*;

use crate::pages::not_found::NotFoundPage;
use dioxus::prelude::*;

#[component]
pub fn NotFound(segments: Vec<String>) -> Element {
    rsx! {
        NotFoundPage { path: segments.join("/") }
    }
}
