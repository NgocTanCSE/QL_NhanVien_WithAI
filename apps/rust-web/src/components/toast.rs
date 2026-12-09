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

//! Toast (port sonner/toast.ts): global signal + provider + `toast_ok`/`toast_err`.
//! Dùng `GlobalSignal` (dioxus-signals 0.6) để gọi từ bất kỳ page nào mà không cần prop drilling.
//!
//! Auto-dismiss sau 4.5s: vòng lặp `use_future` chạy trong scope của provider
//! (không spawn từ hàm global — tránh panic của Dioxus 0.6).

use dioxus::prelude::*;
use dioxus::signals::GlobalSignal;

use crate::api;
use crate::components::icon::Icon;

#[derive(Clone, PartialEq, Debug)]
pub enum ToastKind {
    Ok,
    Err,
}

#[derive(Clone, PartialEq, Debug)]
pub struct ToastItem {
    pub id: u32,
    pub kind: ToastKind,
    pub message: String,
    pub description: Option<String>,
    /// Epoch ms — dùng để auto-dismiss, không hiển thị.
    pub created_at: f64,
}

static TOAST_SEQ: GlobalSignal<u32> = GlobalSignal::new(|| 0);
static TOASTS: GlobalSignal<Vec<ToastItem>> = GlobalSignal::new(Vec::new);

fn push(kind: ToastKind, message: String, description: Option<String>) {
    // `GlobalSignal::write()` trả WritableRef deref tới giá trị đích (&mut u32 / &mut Vec<_>).
    let mut seq = TOAST_SEQ.write();
    *seq += 1;
    let id = *seq;
    TOASTS.write().push(ToastItem {
        id,
        kind: kind.clone(),
        message: message.clone(),
        description: description.clone(),
        created_at: js_sys::Date::now(),
    });
}

/// Đóng một toast cụ thể (nút ✕ trên toast).
pub fn toast_dismiss(id: u32) {
    TOASTS.write().retain(|t| t.id != id);
}

pub fn toast_ok(message: impl Into<String>) {
    push(ToastKind::Ok, message.into(), None);
}

pub fn toast_ok_desc(message: impl Into<String>, description: impl Into<String>) {
    push(ToastKind::Ok, message.into(), Some(description.into()));
}

pub fn toast_err(message: impl Into<String>) {
    push(ToastKind::Err, message.into(), None);
}

pub fn toast_err_desc(message: impl Into<String>, description: impl Into<String>) {
    push(ToastKind::Err, message.into(), Some(description.into()));
}

/// Class suffix cho toast theo kind (dùng trong any-fmt — tránh match trong rsx).
fn toast_kind_class(kind: &ToastKind) -> &'static str {
    match kind {
        ToastKind::Ok => "ok",
        ToastKind::Err => "err",
    }
}

/// Provider — mount một lần ở gốc App (`router::App`). Đọc signal global nên
/// re-render khi có toast mới từ bất kỳ page nào.
#[component]
pub fn ToastProvider() -> Element {
    // Quét mỗi 500ms; toast sống 4.5s. Chỉ write khi thật sự có toast hết hạn
    // để tránh re-render toàn app mỗi nhịp.
    use_future(move || async move {
        loop {
            api::sleep(500).await;
            let now = js_sys::Date::now();
            let expired = TOASTS.read().iter().any(|t| now - t.created_at > 4500.0);
            if expired {
                TOASTS.write().retain(|t| now - t.created_at <= 4500.0);
            }
        }
    });

    let items = TOASTS.read().clone();
    rsx! {
        div { class: "toast-root",
            for t in items {
                { rsx! {
                    div { key: "{t.id}", class: "toast toast-{toast_kind_class(&t.kind)}",
                        div { class: "toast-body",
                            div { class: "toast-title", "{t.message}" }
                            if let Some(d) = &t.description {
                                div { class: "toast-desc", "{d}" }
                            }
                        }
                        button { class: "toast-close",
                            aria_label: "Đóng thông báo",
                            aria_hidden: "true",
                            onclick: move |_| toast_dismiss(t.id),
                            Icon { name: "x", class: "icon icon-xs" }
                        }
                    }
                } }
            }
        }
    }
}
