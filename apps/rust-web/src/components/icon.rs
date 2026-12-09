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

//! Bộ icon line (Lucide-style, stroke 1.8) dùng inline SVG.
//! Không phụ thuộc font/emoji — màu theo `currentColor`, co giãn theo `font-size`.
//!
//! Cách dùng:
//!   Icon { name: "briefcase" }
//!   Icon { name: "bell", class: "icon icon-sm" }

use dioxus::prelude::*;

#[component]
pub fn Icon(
    name: String,
    #[props(default = "icon".to_string())] class: String,
    #[props(default = "1.8".to_string())] stroke: String,
) -> Element {
    rsx! {
        svg {
            class,
            view_box: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            stroke_width: "{stroke}",
            stroke_linecap: "round",
            stroke_linejoin: "round",
            {match name.as_str() {
                "dashboard" => rsx! {
                    rect { x: "3", y: "3", width: "7", height: "9", rx: "1.5" }
                    rect { x: "14", y: "3", width: "7", height: "5", rx: "1.5" }
                    rect { x: "14", y: "12", width: "7", height: "9", rx: "1.5" }
                    rect { x: "3", y: "16", width: "7", height: "5", rx: "1.5" }
                },
                "kanban" => rsx! {
                    rect { x: "3", y: "3", width: "5", height: "18", rx: "1.5" }
                    rect { x: "10", y: "3", width: "5", height: "12", rx: "1.5" }
                    rect { x: "17", y: "3", width: "4", height: "8", rx: "1.5" }
                },
                "briefcase" => rsx! {
                    rect { x: "2", y: "7", width: "20", height: "14", rx: "2" }
                    path { d: "M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" }
                    path { d: "M2 13h20" }
                },
                "calendar" => rsx! {
                    rect { x: "3", y: "4", width: "18", height: "18", rx: "2" }
                    path { d: "M16 2v4M8 2v4M3 10h18" }
                },
                "clipboard-check" => rsx! {
                    rect { x: "8", y: "2", width: "8", height: "4", rx: "1" }
                    path { d: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" }
                    path { d: "m9 14 2 2 4-4" }
                },
                "chart" => rsx! {
                    path { d: "M3 3v18h18" }
                    path { d: "M7 16v-5M12 16V8M17 16v-3" }
                },
                "trending-up" => rsx! {
                    path { d: "m3 17 6-6 4 4 8-8" }
                    path { d: "M15 7h6v6" }
                },
                "users" => rsx! {
                    path { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" }
                    circle { cx: "9", cy: "7", r: "4" }
                    path { d: "M22 21v-2a4 4 0 0 0-3-3.87" }
                    path { d: "M16 3.13a4 4 0 0 1 0 7.75" }
                },
                "user" => rsx! {
                    path { d: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" }
                    circle { cx: "12", cy: "7", r: "4" }
                },
                "id-card" => rsx! {
                    rect { x: "2", y: "4", width: "20", height: "16", rx: "2" }
                    circle { cx: "8", cy: "10", r: "2" }
                    path { d: "M6 16c.5-1.5 1.5-2 2-2s1.5.5 2 2M14 9h4M14 13h4" }
                },
                "clock" => rsx! {
                    circle { cx: "12", cy: "12", r: "9" }
                    path { d: "M12 7v5l3 2" }
                },
                "wallet" => rsx! {
                    path { d: "M21 12V7H5a2 2 0 0 1 0-4h14v4" }
                    path { d: "M3 5v14a2 2 0 0 0 2 2h16v-5" }
                    path { d: "M18 12a2 2 0 0 0 0 4h4v-4Z" }
                },
                "credit-card" => rsx! {
                    rect { x: "2", y: "5", width: "20", height: "14", rx: "2" }
                    path { d: "M2 10h20" }
                },
                "settings" => rsx! {
                    circle { cx: "12", cy: "12", r: "3" }
                    path { d: "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" }
                },
                "shield" => rsx! {
                    path { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" }
                    path { d: "m9 12 2 2 4-4" }
                },
                "file-text" => rsx! {
                    path { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" }
                    path { d: "M14 2v6h6M16 13H8M16 17H8M10 9H8" }
                },
                "history" => rsx! {
                    path { d: "M3 12a9 9 0 1 0 3-6.7L3 8" }
                    path { d: "M3 3v5h5M12 7v5l3 2" }
                },
                "bell" => rsx! {
                    path { d: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" }
                    path { d: "M10.3 21a1.94 1.94 0 0 0 3.4 0" }
                },
                "logout" => rsx! {
                    path { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" }
                    path { d: "m16 17 5-5-5-5M21 12H9" }
                },
                "home" => rsx! {
                    path { d: "m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" }
                    path { d: "M9 22V12h6v10" }
                },
                "search" => rsx! {
                    circle { cx: "11", cy: "11", r: "7" }
                    path { d: "m21 21-4.3-4.3" }
                },
                "map-pin" => rsx! {
                    path { d: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" }
                    circle { cx: "12", cy: "10", r: "3" }
                },
                "code" => rsx! {
                    path { d: "m16 18 6-6-6-6M8 6l-6 6 6 6" }
                },
                "upload-cloud" => rsx! {
                    path { d: "M12 13v8M8 17l4-4 4 4" }
                    path { d: "M20 16.7A5 5 0 0 0 18 7h-1.3A8 8 0 1 0 4 15.3" }
                },
                "plus" => rsx! {
                    path { d: "M12 5v14M5 12h14" }
                },
                "arrow-right" => rsx! {
                    path { d: "M5 12h14M13 6l6 6-6 6" }
                },
                "arrow-up-right" => rsx! {
                    path { d: "M7 17 17 7M7 7h10v10" }
                },
                "sparkles" => rsx! {
                    path { d: "m12 3-1.9 5.1L5 10l5.1 1.9L12 17l1.9-5.1L19 10l-5.1-1.9Z" }
                    path { d: "M5 3v4M3 5h4M19 17v4M17 19h4" }
                },
                "building" => rsx! {
                    rect { x: "4", y: "2", width: "16", height: "20", rx: "2" }
                    path { d: "M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" }
                },
                "mail" => rsx! {
                    rect { x: "2", y: "4", width: "20", height: "16", rx: "2" }
                    path { d: "m22 7-10 6L2 7" }
                },
                "phone" => rsx! {
                    path { d: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c1 .3 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z" }
                },
                "check" => rsx! {
                    path { d: "m20 6-11 11-5-5" }
                },
                "x" => rsx! {
                    path { d: "M18 6 6 18M6 6l12 12" }
                },
                "leaf" => rsx! {
                    path { d: "M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8a7 7 0 0 1-7 7Z" }
                    path { d: "M2 21c0-3 1.9-5.6 5-6" }
                },
                "target" => rsx! {
                    circle { cx: "12", cy: "12", r: "9" }
                    circle { cx: "12", cy: "12", r: "5" }
                    circle { cx: "12", cy: "12", r: "1" }
                },
                "zap" => rsx! {
                    path { d: "m13 2-9 12h7l-1 8 9-12h-7l1-8Z" }
                },
                "filter" => rsx! {
                    path { d: "M22 3H2l8 9.5V19l4 2v-8.5L22 3Z" }
                },
                "external-link" => rsx! {
                    path { d: "M15 3h6v6M10 14 21 3" }
                    path { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }
                },
                "menu" => rsx! {
                    path { d: "M4 6h16M4 12h16M4 18h16" }
                },
                "chevron-down" => rsx! {
                    path { d: "m6 9 6 6 6-6" }
                },
                "activity" => rsx! {
                    path { d: "M22 12h-4l-3 9L9 3l-3 9H2" }
                },
                "award" => rsx! {
                    circle { cx: "12", cy: "8", r: "6" }
                    path { d: "M15.5 13 17 22l-5-3-5 3 1.5-9" }
                },
                "circle-check" => rsx! {
                    circle { cx: "12", cy: "12", r: "9" }
                    path { d: "m8.5 12 2.5 2.5 4.5-5" }
                },
                "layers" => rsx! {
                    path { d: "m12 2 9 5-9 5-9-5 9-5Z" }
                    path { d: "m3 12 9 5 9-5M3 17l9 5 9-5" }
                },
                "database" => rsx! {
                    ellipse { cx: "12", cy: "5", rx: "9", ry: "3" }
                    path { d: "M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5" }
                    path { d: "M3 12c0 1.7 4 3 9 3s9-1.3 9-3" }
                },
                "download" => rsx! {
                    path { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }
                    path { d: "m7 10 5 5 5-5M12 15V3" }
                },
                "eye" => rsx! {
                    path { d: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" }
                    circle { cx: "12", cy: "12", r: "3" }
                },
                "send" => rsx! {
                    path { d: "m22 2-7 20-4-9-9-4Z" }
                    path { d: "M22 2 11 13" }
                },
                "star" => rsx! {
                    path { d: "m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1Z" }
                },
                "refresh" => rsx! {
                    path { d: "M21 12a9 9 0 1 1-3-6.7L21 8" }
                    path { d: "M21 3v5h-5" }
                },
                "lock" => rsx! {
                    rect { x: "4", y: "11", width: "16", height: "10", rx: "2" }
                    path { d: "M8 11V7a4 4 0 0 1 8 0v4" }
                },
                _ => rsx! {
                    circle { cx: "12", cy: "12", r: "8" }
                },
            }}
        }
    }
}
