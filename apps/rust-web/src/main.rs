//! ATS FE — Dioxus 0.6 (CSR/WASM) thay Next.js.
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
