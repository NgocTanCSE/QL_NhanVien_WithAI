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

use dioxus::prelude::*;
use serde_json::{json, Value};

use super::helpers::iso_datetime;
use crate::api;
use crate::components::toast::{toast_err, toast_ok};
use crate::components::ui::{BtnVariant, Button, Input, Table};
use crate::pages::dashboard::DashboardShell;

#[component]
pub fn AdminPosts() -> Element {
    let mut rows = use_signal(|| None::<Vec<Value>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);
    let mut title = use_signal(String::new);
    let mut category = use_signal(|| "announcement".to_string());
    let mut excerpt = use_signal(String::new);
    let mut content = use_signal(String::new);
    let mut status = use_signal(|| "DRAFT".to_string());
    let mut editing = use_signal(|| None::<String>);
    let mut search = use_signal(String::new);

    use_effect(move || {
        let mut rows = rows;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        spawn(async move {
            loading.set(true);
            match api::get_json::<Vec<Value>>("/posts?status=ALL").await {
                Ok(list) => {
                    rows.set(Some(list));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    });

    let submit = move |_| {
        let t = title.read().clone();
        let c = content.read().clone();
        if t.trim().is_empty() || c.trim().is_empty() {
            toast_err("Nhập tiêu đề và nội dung");
            return;
        }
        let body = json!({
            "title": t, "content": c,
            "excerpt": if excerpt.read().is_empty() { Value::Null } else { Value::String(excerpt.read().clone()) },
            "category": category.read().clone(),
            "status": status.read().clone(),
        });
        let edit_id = editing.read().clone();
        spawn(async move {
            let result = match edit_id {
                Some(id) => api::put_json::<Value>(&format!("/posts/{id}"), &body).await,
                None => api::post_json::<Value>("/posts", &body).await,
            };
            match result {
                Ok(_) => {
                    toast_ok("Đã lưu bài viết");
                    title.set(String::new());
                    content.set(String::new());
                    excerpt.set(String::new());
                    editing.set(None);
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let remove = move |id: String| {
        spawn(async move {
            match api::delete_json::<Value>(&format!("/posts/{id}")).await {
                Ok(_) => {
                    toast_ok("Đã xoá bài viết");
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let rows_val = rows.read().clone().unwrap_or_default();
    let error_val = error.read().clone();
    let q = search.read().to_lowercase();
    let filtered: Vec<Value> = rows_val
        .iter()
        .filter(|r| {
            q.is_empty()
                || r.get("title")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_lowercase()
                    .contains(&q)
        })
        .cloned()
        .collect();
    let filtered_empty = filtered.is_empty();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Quản lý bài viết" }
            p { class: "page-subtitle", "Tin tức, thông báo và bài viết tuyển dụng." }
            div { class: "card", style: "max-width:none; margin-top:16px;",
                div { class: "card-title", style: "font-size:16px;", if editing.read().is_some() { "Sửa bài viết" } else { "Tạo bài viết mới" } }
                div { class: "post-form-grid",
                    Input { label: Some("Tiêu đề".to_string()), value: "{title}", onchange: move |e: FormEvent| title.set(e.value()) }
                    Input { label: Some("Danh mục".to_string()), value: "{category}", onchange: move |e: FormEvent| category.set(e.value()) }
                    div { class: "field",
                        span { class: "label", "Trạng thái" }
                        select { class: "input", value: "{status}", onchange: move |e: FormEvent| status.set(e.value()),
                            option { value: "DRAFT", "Nháp" }
                            option { value: "PUBLISHED", "Xuất bản" }
                            option { value: "ARCHIVED", "Lưu trữ" }
                        }
                    }
                }
                Input { label: Some("Mô tả ngắn".to_string()), value: "{excerpt}", onchange: move |e: FormEvent| excerpt.set(e.value()) }
                div { class: "field",
                    span { class: "label", "Nội dung" }
                    textarea { class: "input", style: "min-height:120px;", value: "{content}", onchange: move |e: FormEvent| content.set(e.value()) }
                }
                div { style: "display:flex;gap:8px;",
                    Button { variant: BtnVariant::Primary, onclick: submit, if editing.read().is_some() { "Lưu thay đổi" } else { "Đăng bài" } }
                    if editing.read().is_some() {
                        Button { variant: BtnVariant::Secondary, onclick: move |_| { editing.set(None); title.set(String::new()); content.set(String::new()); excerpt.set(String::new()); }, "Huỷ" }
                    }
                }
            }
            if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
            if let Some(e) = error_val { div { class: "error", "{e}" } }
            div { style: "margin-top:16px;",
                div { style: "max-width:420px;margin-bottom:10px;",
                    Input { label: Some("Tìm bài viết".to_string()), value: "{search}", placeholder: "Tiêu đề...".to_string(), onchange: move |e: FormEvent| search.set(e.value()) }
                }
                Table {
                    thead { tr { th { "Tiêu đề" } th { "Danh mục" } th { "Trạng thái" } th { "Ngày" } th { "Thao tác" } } }
                    tbody {
                        if filtered_empty { tr { td { colspan: "5", class: "hint", style: "text-align:center;padding:30px;", "Chưa có bài viết" } } }
                        for r in filtered {
                            {
                                let id = r.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let t = r.get("title").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let cat = r.get("category").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let st = r.get("status").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let date = iso_datetime(r.get("created_at").and_then(|v| v.as_str()).map(str::to_string));
                                let id_edit = id.clone();
                                let t_edit = t.clone();
                                let content_html = r.get("content").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let ex_edit = r.get("excerpt").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                let cat_edit = cat.clone();
                                let st_edit = st.clone();
                                let id_del = id.clone();
                                rsx! { tr { key: "{id}",
                                    td { div { style: "font-weight:700;", "{t}" } }
                                    td { "{cat}" }
                                    td { span { class: "badge badge-info", "{st}" } }
                                    td { class: "nowrap", "{date}" }
                                    td {
                                        div { style: "display:flex;gap:8px;",
                                            button { class: "btn btn-secondary", r#type: "button",
                                                onclick: move |_| {
                                                    editing.set(Some(id_edit.clone()));
                                                    title.set(t_edit.clone());
                                                    category.set(cat_edit.clone());
                                                    excerpt.set(ex_edit.clone());
                                                    content.set(content_html.clone());
                                                    status.set(st_edit.clone());
                                                },
                                                "Sửa"
                                            }
                                            button { class: "btn btn-danger", r#type: "button", onclick: move |_| remove(id_del.clone()), "Xoá" }
                                        }
                                    }
                                } }
                            }
                        }
                    }
                }
            }
        }
    }
}
