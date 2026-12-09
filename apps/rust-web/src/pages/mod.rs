// Copyright 2026 NgocTanCSE (Lê Ngọc Tân)
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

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
