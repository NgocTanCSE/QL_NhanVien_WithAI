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

use super::helpers::iso_date;
use crate::api;
use crate::components::toast::{toast_err, toast_ok};
use crate::components::ui::{BtnVariant, Button, Input, Table};
use crate::pages::dashboard::{is_hr_admin, DashboardShell};

#[component]
pub fn HrEmployees() -> Element {
    let mut rows = use_signal(|| None::<Vec<Value>>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);
    let mut editing = use_signal(|| None::<String>);
    let mut department = use_signal(String::new);
    let mut position = use_signal(String::new);
    let mut base_salary = use_signal(String::new);
    let mut bank_account = use_signal(String::new);
    let mut tax_code = use_signal(String::new);
    let mut address = use_signal(String::new);
    let mut sync_result = use_signal(|| None::<Value>);
    let mut syncing = use_signal(|| false);

    use_effect(move || {
        let mut rows = rows;
        let mut error = error;
        let mut loading = loading;
        let _ = reload();
        spawn(async move {
            loading.set(true);
            match api::get_json::<Vec<Value>>("/employees/admin/all").await {
                Ok(list) => {
                    rows.set(Some(list));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        });
    });

    let save = move |_| {
        let Some(id) = editing.read().clone() else {
            return;
        };
        let body = json!({
            "department": department.read().clone(),
            "position": position.read().clone(),
            "baseSalary": base_salary.read().parse::<f64>().ok(),
            "bankAccount": bank_account.read().clone(),
            "taxCode": tax_code.read().clone(),
            "address": address.read().clone(),
        });
        spawn(async move {
            match api::put_json::<Value>(&format!("/employees/admin/{id}"), &body).await {
                Ok(_) => {
                    toast_ok("Đã cập nhật nhân viên");
                    editing.set(None);
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let sync_files = move |_| {
        syncing.set(true);
        spawn(async move {
            match api::post_json::<Value>("/storage/admin/sync", &json!({})).await {
                Ok(v) => {
                    toast_ok("Đã hoàn thành đồng bộ tệp tin");
                    sync_result.set(Some(v));
                }
                Err(e) => toast_err(e.message),
            }
            syncing.set(false);
        });
    };

    let rows_val = rows.read().clone().unwrap_or_default();
    let error_val = error.read().clone();
    let sync_val = sync_result.read().clone();
    let (sync_migrated, sync_offers, sync_errors, sync_msg) = match sync_val.as_ref() {
        Some(v) => (
            v.get("candidatesMigrated")
                .and_then(|x| x.as_i64())
                .unwrap_or(0),
            v.get("offersMigrated")
                .and_then(|x| x.as_i64())
                .unwrap_or(0),
            v.get("errors").and_then(|x| x.as_i64()).unwrap_or(0),
            v.get("message")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
        ),
        None => (0, 0, 0, String::new()),
    };
    let can_edit = is_hr_admin();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Quản lý nhân sự" }
            p { class: "page-subtitle", "Hồ sơ nhân viên, phòng ban và lương cơ bản." }
            if !can_edit {
                div { class: "card", style: "max-width:none; margin-top:16px;", div { class: "hint", "Trang này cần quyền HR/Admin." } }
            } else {
                div { class: "card", style: "max-width:none; margin-top:16px;",
                    div { style: "display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;",
                        div {
                            div { class: "card-title", style: "font-size:16px;", "Công cụ đồng bộ CV" }
                            div { class: "hint", "Quét và chuẩn hoá CV chưa có trong hệ thống." }
                        }
                        Button { variant: BtnVariant::Secondary, disabled: syncing(), onclick: sync_files,
                            if syncing() { "Đang đồng bộ..." } else { "Bắt đầu đồng bộ" }
                        }
                    }
                    if sync_val.is_some() {
                        div { style: "display:flex;gap:16px;flex-wrap:wrap;margin-top:10px;",
                            span { class: "badge badge-info", "Đã xử lý: {sync_migrated}" }
                            span { class: "badge badge-info", "Offer: {sync_offers}" }
                            span { class: "badge badge-danger", "Lỗi: {sync_errors}" }
                        }
                        div { class: "hint", "{sync_msg}" }
                    }
                }
                if loading() { div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } } }
                if let Some(e) = error_val { div { class: "error", "{e}" } }
                if let Some(id) = editing.read().clone() {
                    div { class: "card", style: "max-width:none; margin-top:16px;",
                        div { class: "card-title", style: "font-size:16px;", "Sửa nhân viên" }
                        div { style: "display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-top:10px;",
                            Input { label: Some("Phòng ban".to_string()), value: "{department}", onchange: move |e: FormEvent| department.set(e.value()) }
                            Input { label: Some("Chức vụ".to_string()), value: "{position}", onchange: move |e: FormEvent| position.set(e.value()) }
                            Input { label: Some("Lương cơ bản (VND)".to_string()), r#type: "number".to_string(), value: "{base_salary}", onchange: move |e: FormEvent| base_salary.set(e.value()) }
                            Input { label: Some("Số tài khoản".to_string()), value: "{bank_account}", onchange: move |e: FormEvent| bank_account.set(e.value()) }
                            Input { label: Some("Mã số thuế".to_string()), value: "{tax_code}", onchange: move |e: FormEvent| tax_code.set(e.value()) }
                            Input { label: Some("Địa chỉ".to_string()), value: "{address}", onchange: move |e: FormEvent| address.set(e.value()) }
                        }
                        div { style: "display:flex; gap:8px; margin-top:12px;",
                            Button { variant: BtnVariant::Primary, onclick: save, "Lưu" }
                            Button { variant: BtnVariant::Secondary, onclick: move |_| editing.set(None), "Huỷ" }
                        }
                        div { class: "hint", "ID: {id}" }
                    }
                }
                div { style: "margin-top:16px;",
                    Table {
                        thead { tr { th { "Mã NV" } th { "Họ tên" } th { "Email" } th { "Phòng ban" } th { "Chức vụ" } th { "Lương" } th { "" } } }
                        tbody {
                            if rows_val.is_empty() { tr { td { colspan: "7", class: "hint", style: "text-align:center;padding:30px;", "Chưa có nhân viên" } } }
                            for r in rows_val {
                                {
                                    let id = r.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let code = r.get("employee_code").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let name = r.get("full_name").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let email = r.get("email").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let dept = r.get("department").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let pos = r.get("position").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let salary = r.get("base_salary").and_then(|v| v.as_f64()).unwrap_or(0.0);
                                    let bank = r.get("bank_account").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let tax = r.get("tax_code").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let addr = r.get("address").and_then(|v| v.as_str()).unwrap_or("").to_string();
                                    let join = iso_date(r.get("join_date").and_then(|v| v.as_str()).map(str::to_string));
                                    let row_id = id.clone();
                                    rsx! {
                                        tr { key: "{row_id}",
                                            td { "{code}" }
                                            td { div { style: "font-weight:700;", "{name}" } div { class: "hint nowrap", "Vào làm: {join}" } }
                                            td { "{email}" }
                                            td { "{dept}" }
                                            td { "{pos}" }
                                            td { "{salary:.0} VND" }
                                            td { button {
                                                class: "btn btn-ghost", r#type: "button",
                                                onclick: move |_| {
                                                    editing.set(Some(id.clone()));
                                                    department.set(dept.clone());
                                                    position.set(pos.clone());
                                                    base_salary.set(format!("{salary:.0}"));
                                                    bank_account.set(bank.clone());
                                                    tax_code.set(tax.clone());
                                                    address.set(addr.clone());
                                                },
                                                "Sửa"
                                            } }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
