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

//! ATS FE — Dioxus 0.6 (CSR/WASM).
//! main.rs chỉ bootstrap: khai báo module + `dioxus::launch(App)`.
//! API client: src/api.rs · Auth store: src/auth.rs · Router: src/router.rs
//! UI kit: src/components/ · Pages: src/pages/ · Types: src/types.rs

mod api;
mod auth;
mod components;
mod pages;
mod router;
mod types;

fn main() {
    dioxus::launch(router::App);
}
