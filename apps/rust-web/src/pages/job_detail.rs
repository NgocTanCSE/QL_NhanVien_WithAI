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

//! `/jobs/:id` — port components/jobs/job-detail-client.tsx:
//! detail (GET /jobs/public/:id) + form apply trong modal (multipart PDF)
//! + xác thực email (POST /candidates/send-verification + poll /candidates/check-status)
//! + 1-click apply (POST /applications/apply-with-profile).

use dioxus::prelude::*;
use serde_json::{json, Value};
use wasm_bindgen::JsCast;

use crate::api;
use crate::auth;
use crate::components::icon::Icon;
use crate::components::layout::PublicLayout;
use crate::components::toast::{toast_err, toast_err_desc, toast_ok_desc};
use crate::components::ui::{BtnVariant, Button, Input, Label, Modal, Select};
use crate::router::Route;
use crate::types::{format_date, format_salary, CheckStatus, JobDto};

#[component]
pub fn JobDetail(id: String) -> Element {
    // job_id dùng Rc để clone handle vào nhiều closure (use_future / handle_apply / one_click_apply).
    let job_id = std::rc::Rc::new(id.clone());
    // Handle cho use_future load job (Rc clone rẻ).
    let job_id_fut = job_id.clone();
    let job = use_signal(|| None::<JobDto>);
    let loading = use_signal(|| true);
    let load_error = use_signal(|| None::<String>);

    // ---- Form apply ----
    // NOTE (signals 0.6): Writable::set cần `&mut self` → mọi signal khai báo `mut`.
    // Signal được nhiều closure capture thì clone handle vào từng closure (Signal: Clone).
    let full_name = use_signal(|| String::new());
    let email = use_signal(|| String::new());
    let phone = use_signal(|| String::new());
    let source = use_signal(|| "DIRECT".to_string());
    let cv_file = use_signal(|| None::<web_sys::File>);
    let cv_name = use_signal(|| String::new());
    let cv_size = use_signal(|| "0".to_string());
    let apply_open = use_signal(|| false);
    let is_applying = use_signal(|| false);
    let is_sending_verification = use_signal(|| false);
    let is_verified = use_signal(|| false);
    let is_polling = use_signal(|| false);

    let user = use_signal(|| auth::load_user());
    let is_candidate = user
        .read()
        .as_ref()
        .and_then(|u| u.get("role").and_then(|r| r.as_str()))
        == Some("CANDIDATE");

    // Prefill từ ats_user khi mount (port useEffect lần 1 của React).
    use_effect(move || {
        let mut full_name = full_name;
        let mut email = email;
        let mut is_verified = is_verified;
        if let Some(u) = auth::load_user() {
            full_name.set(
                u.get("fullName")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_string(),
            );
            email.set(
                u.get("email")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_string(),
            );
            if u.get("email").and_then(|v| v.as_str()).is_some() {
                is_verified.set(true);
            }
        }
    });

    // Poll check-status mỗi 3s khi is_polling (port useEffect polling của React).
    use_effect(move || {
        let is_polling = is_polling;
        let mut is_verified = is_verified;
        let email = email;
        if !is_polling() {
            return;
        }
        spawn(async move {
            while is_polling() && !is_verified() {
                api::sleep(3000).await;
                if is_verified() || !is_polling() {
                    break;
                }
                let email = email();
                if email.is_empty() || !email.contains('@') {
                    continue;
                }
                match api::get_json::<CheckStatus>(&format!(
                    "/candidates/check-status?email={email}"
                ))
                .await
                {
                    Ok(r) if r.is_verified => {
                        is_verified.set(true);
                        toast_ok_desc("Xác thực email thành công!", "Bây giờ bạn có thể nộp đơn.");
                    }
                    _ => {}
                }
            }
        });
    });

    use_future(move || {
        let mut job = job;
        let mut loading = loading;
        let mut load_error = load_error;
        let job_id = job_id_fut.clone();
        async move {
            match api::get_json::<JobDto>(&format!("/jobs/public/{job_id}")).await {
                Ok(j) => job.set(Some(j)),
                Err(e) => load_error.set(Some(e.message)),
            }
            loading.set(false);
        }
    });

    let job_clone = job.read().clone();

    // ---- Clone signal handle cho các closure dưới đây (mỗi closure capture riêng) ----
    // Gửi email xác thực.
    let full_name_sv = full_name.clone();
    let email_sv = email.clone();
    let mut is_sending_verification_sv = is_sending_verification.clone();
    let mut is_polling_sv = is_polling.clone();
    // Upload CV.
    let mut cv_file_uc = cv_file.clone();
    let mut cv_name_uc = cv_name.clone();
    let mut cv_size_uc = cv_size.clone();
    // Xóa CV.
    let mut cv_file_cl = cv_file.clone();
    let mut cv_name_cl = cv_name.clone();
    // Input onchange (form).
    let mut full_name_in = full_name.clone();
    let mut email_in = email.clone();
    let mut phone_in = phone.clone();
    // Select source onchange.
    let mut source_in = source.clone();
    // Mở modal "Ứng tuyển" (nút CTA).
    let mut apply_open_open = apply_open.clone();
    // Đóng modal (overlay click / X).
    let mut apply_open_close = apply_open.clone();
    let mut is_polling_close = is_polling.clone();
    // 1-click apply.
    let mut apply_open_oc = apply_open.clone();
    let mut is_applying_oc = is_applying.clone();
    let job_id_oc = job_id.clone();
    // Submit form apply.
    let mut full_name_ha = full_name.clone();
    let mut email_ha = email.clone();
    let mut phone_ha = phone.clone();
    let source_ha = source.clone();
    let mut cv_file_ha = cv_file.clone();
    let is_verified_ha = is_verified.clone();
    let mut apply_open_ha = apply_open.clone();
    let mut is_applying_ha = is_applying.clone();
    let job_id_ha = job_id.clone();

    let send_verification = move |_: MouseEvent| {
        let email = email_sv();
        if !email.contains('@') {
            toast_err("Vui lòng nhập email hợp lệ");
            return;
        }
        is_sending_verification_sv.set(true);
        let email2 = email.clone();
        let full_name2 = full_name_sv();
        spawn(async move {
            match api::post_json::<Value>(
                "/candidates/send-verification",
                &json!({ "email": email2, "fullName": full_name2 }),
            )
            .await
            {
                Ok(_) => {
                    is_polling_sv.set(true);
                    toast_ok_desc(
                        "Link xác thực đã được gửi!",
                        "Vui lòng kiểm tra hộp thư và nhấn vào link để tiếp tục.",
                    );
                }
                Err(err) => toast_err_desc("Lỗi khi gửi mail", err.message),
            }
            is_sending_verification_sv.set(false);
        });
    };

    let on_cv_change = move |e: FormEvent| {
        let engine = e.files();
        spawn(async move {
            if let Some(engine) = engine {
                let names = engine.files();
                if let Some(name) = names.into_iter().next() {
                    if let Some(any) = engine.get_native_file(&name).await {
                        if let Ok(file) = any.downcast::<web_sys::File>() {
                            // Đo size TRƯỚC khi move file vào signal.
                            let size = file.size() as f64 / 1024.0 / 1024.0;
                            cv_file_uc.set(Some(*file));
                            cv_name_uc.set(name.clone());
                            cv_size_uc.set(format!("{size:.2}"));
                        }
                    }
                }
            }
        });
    };

    let clear_cv = move |_: MouseEvent| {
        cv_file_cl.set(None);
        cv_name_cl.set(String::new());
    };

    let handle_apply = move |e: FormEvent| {
        let full_name_v = full_name_ha();
        let email_v = email_ha();
        let phone_v = phone_ha();
        let source_v = source_ha();
        let cv_v = cv_file_ha();
        let job_id = job_id_ha.clone();

        if !is_verified_ha() {
            toast_err_desc(
                "Email chưa được xác thực",
                "Vui lòng nhấn nút Xác thực email trước.",
            );
            return;
        }
        // Họ tên chỉ chứa chữ cái + khoảng trắng (port regex /^[a-zA-ZÀ-ỹ\s]+$/).
        if !full_name_v
            .chars()
            .all(|c| c.is_alphabetic() || c.is_whitespace())
            || full_name_v.trim().is_empty()
        {
            toast_err_desc(
                "Họ tên không hợp lệ",
                "Họ tên chỉ được chứa chữ cái và khoảng trắng.",
            );
            return;
        }
        // SĐT 10–11 chữ số.
        if phone_v.len() < 10 || phone_v.len() > 11 || !phone_v.chars().all(|c| c.is_ascii_digit())
        {
            toast_err_desc("Số điện thoại không hợp lệ", "SĐT phải từ 10-11 chữ số.");
            return;
        }
        let Some(file) = cv_v else {
            toast_err_desc("Thiếu hồ sơ CV", "Vui lòng tải lên file CV của bạn.");
            return;
        };

        is_applying_ha.set(true);
        spawn(async move {
            // ---- Multipart FormData (port nộp FormData của React) ----
            let form = match web_sys::FormData::new() {
                Ok(f) => f,
                Err(js) => {
                    is_applying_ha.set(false);
                    toast_err_desc(
                        "Lỗi khi nộp đơn",
                        format!("Không tạo được FormData: {js:?}"),
                    );
                    return;
                }
            };
            let _ = form.append_with_str("jobId", &job_id);
            let _ = form.append_with_str("fullName", &full_name_v);
            let _ = form.append_with_str("email", &email_v);
            let _ = form.append_with_str("phone", &phone_v);
            let _ = form.append_with_str("source", &source_v);
            let blob: web_sys::Blob = file.unchecked_into();
            let _ = form.append_with_blob("cv", &blob);

            match api::post_form("/applications/public/apply", &form).await {
                Ok(data) => {
                    let message = data
                        .get("message")
                        .and_then(|m| m.as_str())
                        .unwrap_or("Nộp đơn thành công!")
                        .to_string();
                    let is_update = data
                        .get("isUpdate")
                        .and_then(|v| v.as_bool())
                        .unwrap_or(false);
                    let desc = if is_update {
                        "Chúng tôi đã ghi nhận bản cập nhật hồ sơ của bạn."
                    } else {
                        "Chúng tôi sẽ sớm liên hệ lại với bạn."
                    };
                    toast_ok_desc(message, desc);
                    apply_open_ha.set(false);
                    full_name_ha.set(String::new());
                    email_ha.set(String::new());
                    phone_ha.set(String::new());
                    cv_file_ha.set(None);
                }
                Err(err) => toast_err_desc("Lỗi khi nộp đơn", err.message),
            }
            is_applying_ha.set(false);
        });
    };

    let one_click_apply = move |_: MouseEvent| {
        is_applying_oc.set(true);
        let job_id = job_id_oc.clone();
        spawn(async move {
            match api::post_json::<Value>(
                "/applications/apply-with-profile",
                &json!({ "jobId": job_id.as_str() }),
            )
            .await
            {
                Ok(data) => {
                    let message = data
                        .get("message")
                        .and_then(|m| m.as_str())
                        .unwrap_or("Nộp đơn thành công!")
                        .to_string();
                    let is_update = data
                        .get("isUpdate")
                        .and_then(|v| v.as_bool())
                        .unwrap_or(false);
                    let desc = if is_update {
                        "Bản cập nhật hồ sơ Google của bạn đã được gửi."
                    } else {
                        "Hồ sơ Google của bạn đã được gửi tới nhà tuyển dụng."
                    };
                    toast_ok_desc(message, desc);
                    apply_open_oc.set(false);
                }
                Err(err) => toast_err_desc("Không thể nộp đơn", err.message),
            }
            is_applying_oc.set(false);
        });
    };

    // ---- Render ----
    if loading() && job_clone.is_none() {
        return rsx! {
            PublicLayout {
                div { class: "empty-state loading",
                    div { class: "spinner" }
                    p { class: "loading-label", "Đang tải tin tuyển dụng..." }
                }
            }
        };
    }

    let Some(job) = job_clone else {
        return rsx! {
            PublicLayout {
                div { class: "empty-state",
                    h3 { class: "empty-state-title", "Tin tuyển dụng không tồn tại" }
                    Link { to: Route::Jobs {}, "← Quay lại danh sách việc làm" }
                }
            }
        };
    };

    let title = job.title.clone();
    let salary = format_salary(job.salary_min, job.salary_max);
    let deadline_fmt = format_date(job.deadline.clone());
    let headcount = job.head_count.unwrap_or(1);
    let count = job.applications_count();
    let description = job.description.clone().unwrap_or_default();

    rsx! {
        PublicLayout {
            div { class: "container job-detail-page",
                // ---- Thẻ công việc ----
                div { class: "job-hero",
                    div { class: "job-hero-accent" }
                    h1 { class: "job-hero-title", "{title}" }
                    div { class: "job-hero-meta",
                        div { class: "job-hero-meta-item",
                            Icon { name: "map-pin", class: "icon icon-sm job-hero-meta-icon" }
                            "TP.Hồ Chí Minh, VN"
                        }
                        div { class: "job-hero-meta-item",
                            Icon { name: "briefcase", class: "icon icon-sm job-hero-meta-icon" }
                            "{salary}"
                        }
                        div { class: "job-hero-meta-item",
                            Icon { name: "calendar", class: "icon icon-sm job-hero-meta-icon" }
                            "Hạn chót: {deadline_fmt}"
                        }
                        div { class: "job-hero-meta-item",
                            Icon { name: "users", class: "icon icon-sm job-hero-meta-icon" }
                            "Chỉ tiêu: {headcount} người"
                        }
                        div { class: "job-hero-meta-count",
                            span { style: "display:inline-flex;align-items:center;gap:6px;", Icon { name: "users", class: "icon icon-sm" } "{count} người đã ứng tuyển" }
                        }
                    }
                    div { class: "job-hero-actions",
                        Button {
                            variant: BtnVariant::Primary,
                            onclick: move |_| apply_open_open.set(true),
                            "Ứng Tuyển Ngay"
                            Icon { name: "arrow-right", class: "icon icon-xs btn-arrow" }
                        }
                        if is_candidate {
                            Button {
                                variant: BtnVariant::Secondary,
                                disabled: is_applying(),
                                onclick: one_click_apply,
                                Icon { name: "zap", class: "icon icon-xs" }
                                "1-Click Apply (Google Profile)"
                            }
                        }
                    }
                }

                // ---- Modal form apply ----
                Modal {
                    open: apply_open(),
                    on_close: move |_| {
                        apply_open_close.set(false);
                        is_polling_close.set(false);
                    },
                    title: Some("Đơn Ứng Tuyển".to_string()),
                    description: Some(format!("Bạn đang ứng tuyển vị trí {title}.")),
                    { rsx! {
                        form { onsubmit: handle_apply,
                            Label { text: "Họ và tên".to_string(), htmlfor: "fullName".to_string() }
                            Input {
                                r#type: "text",
                                placeholder: "Nguyễn Văn A",
                                value: full_name(),
                                onchange: move |e: FormEvent| full_name_in.set(e.value()),
                            }

                            Label { text: "Email".to_string(), htmlfor: "email".to_string() }
                            div { class: "field field-inline",
                                Input {
                                    r#type: "email",
                                    placeholder: "nguyenvana@gmail.com",
                                    value: email(),
                                    onchange: move |e: FormEvent| email_in.set(e.value()),
                                    disabled: is_verified(),
                                }
                                Button {
                                    variant: BtnVariant::Secondary,
                                    disabled: is_verified() || is_sending_verification() || email().is_empty(),
                                    onclick: send_verification,
                                    if is_sending_verification() { "Đang gửi..." } else if is_verified() { "Đã xác thực" } else if is_polling() { "Đã gửi mail..." } else { "Xác thực" }
                                }
                            }
                            if is_polling() && !is_verified() {
                                p { class: "poll-note", "● Hệ thống đang chờ bạn nhấn vào link trong email..." }
                            }

                            Label { text: "Số điện thoại".to_string(), htmlfor: "phone".to_string() }
                            Input {
                                r#type: "tel",
                                placeholder: "0901234567",
                                value: phone(),
                                onchange: move |e: FormEvent| phone_in.set(e.value()),
                            }

                            Label { text: "Upload CV (Dạng PDF)".to_string(), htmlfor: "cv".to_string() }
                            div { class: "cv-zone",
                                div { class: "cv-zone-inner",
                                    if !cv_name().is_empty() {
                                        { rsx! {
                                            div { class: "cv-selected",
                                                div { class: "cv-icon", Icon { name: "file-text" } }
                                                div { class: "cv-info",
                                                    p { class: "cv-name", "{cv_name()}" }
                                                    p { class: "cv-meta", "{cv_size()} MB • PDF Ready" }
                                                }
                                                Button {
                                                    variant: BtnVariant::Ghost,
                                                    onclick: clear_cv,
                                                    Icon { name: "x", class: "icon icon-xs" }
                                                }
                                            }
                                        } }
                                    }
                                    if cv_name().is_empty() {
                                        { rsx! {
                                            div { class: "cv-placeholder",
                                                div { class: "cv-placeholder-icon", Icon { name: "upload-cloud" } }
                                                p { class: "cv-placeholder-title", "Nhấn để chọn file CV của bạn" }
                                                p { class: "cv-placeholder-sub", "Hỗ trợ định dạng PDF, tối đa 5MB" }
                                            }
                                        } }
                                    }
                                }
                                input {
                                    id: "cv-input",
                                    r#type: "file",
                                    accept: ".pdf",
                                    class: "drop-input-overlay",
                                    aria_label: "Tải lên file CV (PDF)",
                                    onchange: on_cv_change,
                                }
                            }

                            Label { text: "Bạn biết tin tuyển dụng này qua đâu?".to_string(), htmlfor: "source".to_string() }
                            Select {
                                value: source(),
                                onchange: move |e: FormEvent| source_in.set(e.value()),
                                options: vec![
                                    ("DIRECT".to_string(), "Truy cập trực tiếp".to_string()),
                                    ("FACEBOOK".to_string(), "Facebook".to_string()),
                                    ("LINKEDIN".to_string(), "LinkedIn".to_string()),
                                    ("OTHER".to_string(), "Khác".to_string()),
                                ],
                            }

                            Button {
                                r#type: "submit",
                                disabled: is_applying() || !is_verified(),
                                if is_applying() {
                                    if is_verified() { "Đang nộp đơn..." } else { "Vui lòng xác thực email để nộp đơn" }
                                } else if !is_verified() {
                                    "Vui lòng xác thực email để nộp đơn"
                                } else {
                                    "Nộp Đơn Ứng Tuyển"
                                }
                            }
                        }
                    } }
                }

                // ---- Mô tả công việc (HTML từ API) ----
                div { class: "job-description", dangerous_inner_html: "{description}" }

                // ---- 2 card thông tin phụ ----
                div { class: "job-features",
                    div { class: "feature-card",
                        div { class: "feature-card-icon", Icon { name: "circle-check" } }
                        div { class: "feature-card-body",
                            h4 { "Quy trình nhanh chóng" }
                            p { "Bạn sẽ nhận được phản hồi trong vòng 48h từ khi gửi hồ sơ." }
                        }
                    }
                    div { class: "feature-card",
                        div { class: "feature-card-icon", Icon { name: "circle-check" } }
                        div { class: "feature-card-body",
                            h4 { "Phỏng vấn linh hoạt" }
                            p { "Hỗ trợ phỏng vấn Online/Offline tùy thuộc vào vị trí của bạn." }
                        }
                    }
                }
            }
        }
    }
}
