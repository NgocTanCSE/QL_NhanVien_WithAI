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

use crate::api;
use crate::components::toast::{toast_err, toast_ok};
use crate::components::ui::{BtnVariant, Button, Input};
use crate::pages::dashboard::DashboardShell;

#[component]
pub fn EmployeeProfile() -> Element {
    let mut loaded = use_signal(|| false);
    let mut error = use_signal(|| None::<String>);
    let mut department = use_signal(String::new);
    let mut position = use_signal(String::new);
    let mut base_salary = use_signal(String::new);
    let mut bank_account = use_signal(String::new);
    let mut tax_code = use_signal(String::new);
    let mut address = use_signal(String::new);
    let mut notes = use_signal(String::new);

    use_future(move || {
        let mut loaded = loaded;
        let mut error = error;
        let mut department = department;
        let mut position = position;
        let mut base_salary = base_salary;
        let mut bank_account = bank_account;
        let mut tax_code = tax_code;
        let mut address = address;
        let mut notes = notes;
        async move {
            match api::get_json::<Value>("/employees/profile").await {
                Ok(p) => {
                    department.set(
                        p.get("department")
                            .and_then(|v| v.as_str())
                            .unwrap_or("")
                            .to_string(),
                    );
                    position.set(
                        p.get("position")
                            .and_then(|v| v.as_str())
                            .unwrap_or("")
                            .to_string(),
                    );
                    base_salary.set(
                        p.get("base_salary")
                            .and_then(|v| v.as_f64())
                            .map(|v| format!("{v:.0}"))
                            .unwrap_or_default(),
                    );
                    bank_account.set(
                        p.get("bank_account")
                            .and_then(|v| v.as_str())
                            .unwrap_or("")
                            .to_string(),
                    );
                    tax_code.set(
                        p.get("tax_code")
                            .and_then(|v| v.as_str())
                            .unwrap_or("")
                            .to_string(),
                    );
                    address.set(
                        p.get("address")
                            .and_then(|v| v.as_str())
                            .unwrap_or("")
                            .to_string(),
                    );
                    notes.set(
                        p.get("notes")
                            .and_then(|v| v.as_str())
                            .unwrap_or("")
                            .to_string(),
                    );
                    loaded.set(true);
                }
                Err(e) => error.set(Some(e.message)),
            }
        }
    });

    let save = move |_| {
        let body = json!({
            "department": department.read().clone(),
            "position": position.read().clone(),
            "baseSalary": base_salary.read().parse::<f64>().ok(),
            "bankAccount": bank_account.read().clone(),
            "taxCode": tax_code.read().clone(),
            "address": address.read().clone(),
            "notes": notes.read().clone(),
        });
        spawn(async move {
            match api::put_json::<Value>("/employees/profile", &body).await {
                Ok(_) => toast_ok("Đã lưu hồ sơ"),
                Err(e) => toast_err(e.message),
            }
        });
    };

    let error_val = error.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Hồ sơ nhân viên" }
            p { class: "page-subtitle", "Cập nhật thông tin phòng ban, lương và ngân hàng." }
            if let Some(e) = error_val {
                div { class: "card", style: "max-width:none;margin-top:16px;", div { class: "error", "{e}" } }
            } else if loaded() {
                div { class: "card", style: "max-width:none;margin-top:16px;",
                    div { style: "display:grid; grid-template-columns:1fr 1fr; gap:12px;",
                        Input { label: Some("Phòng ban".to_string()), value: "{department}", onchange: move |e: FormEvent| department.set(e.value()) }
                        Input { label: Some("Chức vụ".to_string()), value: "{position}", onchange: move |e: FormEvent| position.set(e.value()) }
                        Input { label: Some("Lương cơ bản".to_string()), r#type: "number".to_string(), value: "{base_salary}", onchange: move |e: FormEvent| base_salary.set(e.value()) }
                        Input { label: Some("Số tài khoản".to_string()), value: "{bank_account}", onchange: move |e: FormEvent| bank_account.set(e.value()) }
                        Input { label: Some("Mã số thuế".to_string()), value: "{tax_code}", onchange: move |e: FormEvent| tax_code.set(e.value()) }
                        Input { label: Some("Địa chỉ".to_string()), value: "{address}", onchange: move |e: FormEvent| address.set(e.value()) }
                    }
                    Input { label: Some("Ghi chú".to_string()), value: "{notes}", onchange: move |e: FormEvent| notes.set(e.value()) }
                    Button { variant: BtnVariant::Primary, onclick: save, "Lưu hồ sơ" }
                }
            } else {
                div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải..." } }
            }
        }
    }
}
