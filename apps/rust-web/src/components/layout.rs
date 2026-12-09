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

//! Layout public (port components/layout/public-header.tsx + footer.tsx + logo.tsx).
//! Header: logo, link Tuyển Dụng, avatar dropdown (user từ localStorage ats_user) + logout.
//! Footer: 3 cột link + copyright.

use dioxus::prelude::*;

use crate::api;
use crate::auth;
use crate::components::icon::Icon;
use crate::router::Route;

// ---------- Logo (port logo.tsx — mark funnel + wordmark) ----------

#[component]
pub fn Logo(#[props(default = false)] icon_only: bool) -> Element {
    rsx! {
        div { class: "logo-flex", aria_hidden: "true",
            svg { view_box: "0 0 40 40", fill: "none", xmlns: "http://www.w3.org/2000/svg", class: "logo-icon",
                path {
                    d: "M11 8 L29 8 C30.1046 8 31 8.8954 31 10 L31 14 L28 20 L22 28 L18 28 L12 20 L9 14 L9 10 C9 8.8954 9.8954 8 11 8 Z",
                    stroke: "currentColor", stroke_width: 2, stroke_linejoin: "round",
                }
                path {
                    d: "M14 16 C14 16 17 22 20 26 C23 22 26 16 26 16",
                    stroke: "currentColor", stroke_width: 1.5, stroke_linecap: "round",
                    stroke_dasharray: "1 3", opacity: 0.35,
                }
                circle { cx: 20, cy: 27, r: 3.2, fill: "currentColor" }
            }
            if !icon_only {
                span { class: "logo-wordmark",
                    span { "ATS" }
                    span { " Premium" }
                }
            }
        }
    }
}

// ---------- Public header ----------

#[component]
pub fn PublicHeader() -> Element {
    let mut user = use_signal(|| auth::load_user());
    let mut menu_open = use_signal(|| false);
    let navigator = use_navigator();

    let toggle_menu = move |_: MouseEvent| menu_open.toggle();

    let logout = move |_: MouseEvent| {
        spawn(async move {
            // Bỏ qua lỗi mạng — cookie HttpOnly vẫn bị server xóa.
            let _ =
                api::post_json::<serde_json::Value>("/auth/logout", &serde_json::json!({})).await;
        });
        auth::clear_user();
        user.set(None);
        menu_open.set(false);
        crate::components::toast::toast_ok("Đã đăng xuất");
        navigator.replace(Route::Home {});
    };

    let email_initial = user
        .read()
        .as_ref()
        .and_then(|u| u.get("email").and_then(|e| e.as_str()))
        .unwrap_or("")
        .to_string();
    let initial = email_initial
        .chars()
        .next()
        .unwrap_or('U')
        .to_string()
        .to_uppercase();

    rsx! {
        nav { class: "site-header",
            Link { to: Route::Home {}, class: "header-logo",
                Logo {}
            }
            div { class: "header-right",
                Link { to: Route::Jobs {}, class: "header-link", "Tuyển Dụng" }

                if user.read().is_some() {
                    div { class: "dropdown",
                        button { class: "dropdown-trigger", onclick: toggle_menu,
                            div { class: "avatar", "{initial}" }
                        }
                        if menu_open() {
                            div { class: "dropdown-menu",
                                div { class: "dropdown-email",
                                    div { class: "dropdown-name",
                                        { user.read().as_ref()
                                            .and_then(|u| u.get("fullName").and_then(|f| f.as_str()))
                                            .filter(|s| !s.is_empty())
                                            .map(|s| s.to_string())
                                            .unwrap_or_else(|| "Người dùng".to_string()) }
                                    }
                                    div { class: "dropdown-sub",
                                        { user.read().as_ref()
                                            .and_then(|u| u.get("email").and_then(|e| e.as_str()))
                                            .unwrap_or("") }
                                    }
                                }
                                div { class: "dropdown-divider" }
                                Link { to: Route::Dashboard {}, class: "dropdown-item",
                                    Icon { name: "dashboard", class: "icon icon-sm dropdown-icon" }
                                    "Bảng điều khiển"
                                }
                                if user.read().as_ref().and_then(|u| u.get("role").and_then(|r| r.as_str())) == Some("CANDIDATE") {
                                    Link { to: Route::MyApplications {}, class: "dropdown-item",
                                        Icon { name: "file-text", class: "icon icon-sm dropdown-icon" }
                                        "Hồ sơ ứng tuyển"
                                    }
                                }
                                div { class: "dropdown-divider" }
                                button { class: "dropdown-item danger", onclick: logout,
                                    Icon { name: "logout", class: "icon icon-sm dropdown-icon" }
                                    "Đăng xuất"
                                }
                            }
                        }
                    }
                } else {
                    Link { to: Route::Login {},
                        div { class: "btn btn-secondary header-login", "Đăng nhập" }
                    }
                }
            }
        }
    }
}

// ---------- Footer (port footer.tsx) ----------

#[component]
pub fn Footer() -> Element {
    let year = js_sys::Date::new_0().get_full_year() as i32;
    rsx! {
        footer { class: "site-footer",
            div { class: "footer-inner",
                div { class: "footer-col-wide",
                    Link { to: Route::Home {}, class: "logo-flex", Logo {} }
                    p { class: "footer-tagline",
                        "Hệ thống Quản lý Tuyển dụng thông minh kết nối tài năng hàng đầu với cơ hội nghề nghiệp đột phá."
                    }
                }
                div { class: "footer-col",
                    h4 { class: "footer-heading", "Khám Phá" }
                    ul { class: "footer-list",
                        li { Link { to: Route::Jobs {}, "Vị trí tuyển dụng" } }
                        li { Link { to: Route::Home {}, "Về chúng tôi" } }
                        li { Link { to: Route::Dashboard {}, "Dành cho Nhà tuyển dụng" } }
                    }
                }
                div { class: "footer-col",
                    h4 { class: "footer-heading", "Pháp Lý" }
                    ul { class: "footer-list",
                        li { Link { to: Route::Privacy {}, "Chính sách Bảo mật" } }
                        li { Link { to: Route::Terms {}, "Điều khoản Sử dụng" } }
                        li { Link { to: Route::Cookies {}, "Chính sách Cookies" } }
                    }
                }
            }
            div { class: "footer-bottom",
                p { class: "footer-copyright", "© {year} ATS Premium — Hệ thống Tuyển dụng thông minh. All rights reserved." }
                span { class: "footer-version", "Phiên bản 2.0" }
            }
        }
    }
}

/// Vỏ trang public: header + main (flex-1) + footer. Port layout của từng public page.
#[component]
pub fn PublicLayout(children: Element) -> Element {
    rsx! {
        div { class: "page page-layout",
            PublicHeader {}
            main { class: "flex-1", {children} }
            Footer {}
        }
    }
}
