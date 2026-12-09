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

//! UI kit plain-CSS (port components/ui/* — giữ NGUYÊN ý nghĩa class Tailwind,
//! chuyển thành class CSS tĩnh trong assets/app.css).
//! Button (primary/secondary/danger/ghost), card, input, label, select, textarea,
//! badge, skeleton, progress, table wrapper, modal đơn giản.

use dioxus::prelude::*;

// ---------- Button ----------

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum BtnVariant {
    Primary,
    Secondary,
    Danger,
    Ghost,
}

#[component]
pub fn Button(
    #[props(default = BtnVariant::Primary)] variant: BtnVariant,
    #[props(default = false)] disabled: bool,
    #[props(default = "button".to_string())] r#type: String,
    #[props(optional)] onclick: EventHandler<MouseEvent>,
    children: Element,
) -> Element {
    let class = match variant {
        BtnVariant::Primary => "btn btn-primary".to_string(),
        BtnVariant::Secondary => "btn btn-secondary".to_string(),
        BtnVariant::Danger => "btn btn-danger".to_string(),
        BtnVariant::Ghost => "btn btn-ghost".to_string(),
    };
    rsx! {
        button { class, r#type, disabled, onclick, {children} }
    }
}

// ---------- Input / Label ----------

#[component]
pub fn Input(
    #[props(optional)] label: Option<String>,
    #[props(default = "text".to_string())] r#type: String,
    #[props(default = "".to_string())] placeholder: String,
    value: String,
    #[props(optional)] onchange: EventHandler<FormEvent>,
    #[props(default = false)] disabled: bool,
    #[props(default = false)] required: bool,
    #[props(default = "off".to_string())] autocomplete: String,
) -> Element {
    rsx! {
        div { class: "field",
            if let Some(text) = label {
                span { class: "label", "{text}" }
            }
            input {
                class: "input",
                r#type,
                placeholder,
                value,
                oninput: onchange,
                disabled,
                required,
                autocomplete,
            }
        }
    }
}

#[component]
pub fn Label(text: String, #[props(default = "".to_string())] htmlfor: String) -> Element {
    rsx! {
        label { r#for: htmlfor, class: "label", "{text}" }
    }
}

#[component]
pub fn Textarea(
    #[props(optional)] label: Option<String>,
    #[props(default = "".to_string())] placeholder: String,
    value: String,
    #[props(optional)] onchange: EventHandler<FormEvent>,
    #[props(default = 6)] rows: u8,
) -> Element {
    rsx! {
        div { class: "field",
            if let Some(text) = label {
                span { class: "label", "{text}" }
            }
            textarea {
                class: "input",
                placeholder,
                value,
                oninput: onchange,
                rows,
            }
        }
    }
}

// ---------- Select ----------

/// options = Vec<(value, label)>.
#[component]
pub fn Select(
    #[props(optional)] label: Option<String>,
    value: String,
    #[props(optional)] onchange: EventHandler<FormEvent>,
    options: Vec<(String, String)>,
) -> Element {
    rsx! {
        div { class: "field",
            if let Some(text) = label {
                span { class: "label", "{text}" }
            }
            select {
                class: "input",
                value,
                onchange,
                { options.iter().map(|(v, label)| rsx! {
                    option { value: "{v}", "{label}" }
                }) }
            }
        }
    }
}

// ---------- Badge ----------

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum BadgeKind {
    Info,
    Success,
    Danger,
}

#[component]
pub fn Badge(#[props(default = BadgeKind::Info)] kind: BadgeKind, text: String) -> Element {
    let class = match kind {
        BadgeKind::Info => "badge badge-info".to_string(),
        BadgeKind::Success => "badge badge-success".to_string(),
        BadgeKind::Danger => "badge badge-danger".to_string(),
    };
    rsx! {
        span { class, "{text}" }
    }
}

// ---------- Card ----------

#[component]
pub fn Card(
    #[props(optional)] title: Option<String>,
    #[props(optional)] description: Option<String>,
    children: Element,
) -> Element {
    rsx! {
        div { class: "card",
            if title.is_some() || description.is_some() {
                div { class: "card-header",
                    if let Some(t) = title {
                        div { class: "card-title", "{t}" }
                    }
                    if let Some(d) = description {
                        div { class: "card-description", "{d}" }
                    }
                }
            }
            div { class: "card-body", {children} }
        }
    }
}

// ---------- Skeleton ----------

#[component]
pub fn Skeleton(
    #[props(default = 100.0)] width_pct: f64,
    #[props(default = 14.0)] height: f64,
    #[props(default = 999.0)] radius: f64,
) -> Element {
    let radius = if radius > 100.0 { height / 2.0 } else { radius };
    rsx! {
        div {
            class: "skeleton",
            style: "width: {width_pct}%; height: {height}px; border-radius: {radius}px;",
        }
    }
}

// ---------- Progress ----------

#[component]
pub fn Progress(value: f64, #[props(default = 0.0)] max: f64) -> Element {
    let pct = if max > 0.0 {
        (value / max * 100.0).clamp(0.0, 100.0)
    } else {
        value.clamp(0.0, 100.0)
    };
    rsx! {
        div { class: "progress",
            div { class: "progress-bar", style: "width: {pct}%" }
        }
    }
}

// ---------- Table wrapper ----------

#[component]
pub fn Table(children: Element) -> Element {
    rsx! {
        div { class: "table-wrap",
            table { class: "table", {children} }
        }
    }
}

// ---------- Modal ----------

#[component]
pub fn Modal(
    open: bool,
    #[props(optional)] title: Option<String>,
    #[props(optional)] description: Option<String>,
    #[props(optional)] on_close: EventHandler<MouseEvent>,
    children: Element,
) -> Element {
    if !open {
        return rsx! {};
    }
    rsx! {
        div { class: "modal-overlay", role: "dialog", aria_modal: "true", onclick: on_close,
            div { class: "modal-content",
                onclick: move |e: MouseEvent| e.stop_propagation(),
                div { class: "modal-header",
                    if let Some(t) = title {
                        div { class: "modal-title", "{t}" }
                    }
                    if let Some(d) = description {
                        div { class: "modal-description", "{d}" }
                    }
                }
                div { class: "modal-body", {children} }
            }
        }
    }
}
