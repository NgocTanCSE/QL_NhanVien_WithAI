//! Toast (port sonner/toast.ts): global signal + provider + `toast_ok`/`toast_err`.
//! Dùng `GlobalSignal` (dioxus-signals 0.6) để gọi từ bất kỳ page nào mà không cần prop drilling.
//!
//! DEVIATION: toast KHÔNG auto-dismiss. `spawn` auto-dismiss ở bản trước chạy ngoài
//! component scope → panic ở Dioxus 0.6. Toast giữ tới khi reload trang;
//! người dùng đóng từng cái qua nút ✕ (toast_dismiss).

use dioxus::prelude::*;
use dioxus::signals::GlobalSignal;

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
    });
    // DEVIATION: không spawn auto-dismiss (spawn ngoài component scope sẽ panic).
    // Toast còn lại tới khi reload; đóng tay qua toast_dismiss(id).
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
