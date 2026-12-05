//! Application detail (bản gọn) — port ý chính từ applications/[id]/page.tsx:
//! xem hồ sơ, cập nhật notes/evaluationScore, chạy phân tích AI, xem offer.

use dioxus::prelude::*;
use serde_json::{json, Value};

use super::{fmt_date, fmt_datetime, DashboardShell};
use crate::api;
use crate::components::toast::{toast_err, toast_ok};

#[component]
pub fn ApplicationDetail(id: String) -> Element {
    let mut app = use_signal(|| None::<Value>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut notes = use_signal(String::new);
    let mut eval_score = use_signal(String::new);
    let mut saving = use_signal(|| false);
    let mut analyzing = use_signal(|| false);
    let mut reload = use_signal(|| 0);

    let id_fetch = id.clone();
    use_future(move || {
        let id = id_fetch.clone();
        let mut app = app;
        let mut error = error;
        let mut loading = loading;
        let mut notes = notes;
        let mut eval_score = eval_score;
        let _ = reload();
        async move {
            loading.set(true);
            match api::get_json::<Value>(&format!("/applications/{id}")).await {
                Ok(a) => {
                    notes.set(
                        a.get("notes")
                            .and_then(|v| v.as_str())
                            .unwrap_or("")
                            .to_string(),
                    );
                    eval_score.set(
                        a.get("evaluationScore")
                            .and_then(|v| v.as_f64())
                            .map(|v| v.to_string())
                            .unwrap_or_default(),
                    );
                    app.set(Some(a));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            loading.set(false);
        }
    });

    let id_for_save = id.clone();
    let save = move |_| {
        let body = json!({
            "notes": notes.read().clone(),
            "evaluationScore": eval_score.read().parse::<f64>().ok(),
        });
        saving.set(true);
        let id_save = id_for_save.clone();
        spawn(async move {
            match api::put_json::<Value>(&format!("/applications/{id_save}"), &body).await {
                Ok(_) => {
                    toast_ok("Đã lưu đánh giá");
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
            saving.set(false);
        });
    };

    let id_for_analyze = id.clone();
    let analyze = move |_| {
        analyzing.set(true);
        let id_analyze = id_for_analyze.clone();
        spawn(async move {
            match api::post_json::<Value>(
                &format!("/applications/{id_analyze}/analyze"),
                &json!({}),
            )
            .await
            {
                Ok(_) => {
                    toast_ok("Đã chạy phân tích AI");
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
            analyzing.set(false);
        });
    };

    let app_val = app.read().clone();
    let error_val = error.read().clone();

    rsx! {
        DashboardShell {
            h1 { class: "page-title", "Hồ sơ ứng tuyển" }
            div { class: "hint", "Application ID: {id}" }
            if loading() {
                div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải hồ sơ..." } }
            }
            if let Some(e) = error_val { div { class: "error", "{e}" } }
            if let Some(a) = app_val {
                {
                    let candidate_name = a.pointer("/candidate/fullName").and_then(|v| v.as_str()).unwrap_or("Ứng viên").to_string();
                    let email = a.pointer("/candidate/email").and_then(|v| v.as_str()).unwrap_or("").to_string();
                    let phone = a.pointer("/candidate/phone").and_then(|v| v.as_str()).unwrap_or("-").to_string();
                    let job_title = a.pointer("/job/title").and_then(|v| v.as_str()).unwrap_or("-").to_string();
                    let status = a.get("status").and_then(|v| v.as_str()).unwrap_or("NEW").to_string();
                    let applied = fmt_date(a.get("appliedAt").and_then(|v| v.as_str()).map(str::to_string));
                    let ai_score = a.get("aiMatchingScore").and_then(|v| v.as_f64());
                    let ai_analysis = a.get("aiAnalysis").cloned().unwrap_or(Value::Null);
                    let offer = a.get("offer").cloned().unwrap_or(Value::Null);
                    let offer_status = offer.get("status").and_then(|v| v.as_str()).unwrap_or("").to_string();
                    let offer_salary = offer.get("salaryOffered").and_then(|v| v.as_f64());
                    let updated_label = fmt_datetime(a.get("updatedAt").and_then(|v| v.as_str()).map(str::to_string));
                    let ai_label = match ai_score {
                        Some(s) => format!("AI Match: {s:.0}%"),
                        None => "AI: Chưa phân tích".to_string(),
                    };
                    let ai_json = serde_json::to_string_pretty(&ai_analysis).unwrap_or_default();
                    let offer_label = if offer.is_null() {
                        "Chưa có offer".to_string()
                    } else {
                        format!("Offer: {offer_status}")
                    };
                    let offer_salary_label = match offer_salary {
                        Some(s) => format!("{}", s),
                        None => "-".to_string(),
                    };
                    rsx! {
                        div { style: "display:grid; grid-template-columns:2fr 1fr; gap:18px; margin-top:16px; align-items:start;",
                            div {
                                div { class: "card", style: "max-width:none;",
                                    div { class: "card-title", "{candidate_name}" }
                                    div { class: "hint", "Email: {email}" }
                                    div { class: "hint", "SĐT: {phone}" }
                                    div { class: "hint", "Vị trí: {job_title}" }
                                    div { class: "hint", "Trạng thái: {status}" }
                                    div { class: "hint", "Ngày nộp: {applied}" }
                                }
                                div { class: "card", style: "max-width:none; margin-top:14px;",
                                    div { class: "card-title", style: "font-size:16px;", "Đánh giá nội bộ" }
                                    label { class: "field",
                                        span { class: "label", "Ghi chú" }
                                        textarea {
                                            class: "input",
                                            style: "min-height:90px;",
                                            value: "{notes}",
                                            oninput: move |e| notes.set(e.value()),
                                        }
                                    }
                                    label { class: "field",
                                        span { class: "label", "Điểm đánh giá (0-5)" }
                                        input {
                                            class: "input",
                                            r#type: "number",
                                            step: "0.1",
                                            min: "0",
                                            max: "5",
                                            value: "{eval_score}",
                                            oninput: move |e| eval_score.set(e.value()),
                                        }
                                    }
                                    button {
                                        class: "btn btn-primary",
                                        style: "margin-top:12px;",
                                        disabled: saving(),
                                        onclick: save,
                                        "Lưu đánh giá"
                                    }
                                }
                            }
                            div {
                                div { class: "card", style: "max-width:none;",
                                    div { class: "card-title", style: "font-size:16px;", "{ai_label}" }
                                    div { class: "hint", "Cập nhật: {updated_label}" }
                                    button {
                                        class: "btn btn-secondary",
                                        style: "margin-top:10px; width:100%;",
                                        disabled: analyzing(),
                                        onclick: analyze,
                                        "⚡ Phân tích AI"
                                    }
                                    pre {
                                        style: "margin-top:10px; max-height:220px; overflow:auto; font-size:11px; color:var(--muted); background:#0b0b0c; border:1px solid var(--line); border-radius:10px; padding:10px; white-space:pre-wrap;",
                                        "{ai_json}"
                                    }
                                }
                                div { class: "card", style: "max-width:none; margin-top:14px;",
                                    div { class: "card-title", style: "font-size:16px;", "{offer_label}" }
                                    div { class: "hint", "Lương offer: {offer_salary_label}" }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
