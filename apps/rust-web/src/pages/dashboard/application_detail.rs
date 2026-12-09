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

//! Application detail — port đầy đủ applications/[id]/page.tsx:
//! hồ sơ + CV, AI analysis, đổi trạng thái, offer (tạo/accept/reject),
//! assessment (tạo/link), thảo luận nội bộ (comments).

use std::rc::Rc;

use dioxus::prelude::*;
use serde_json::{json, Value};

use super::{fmt_date, fmt_datetime, DashboardShell};
use crate::api;
use crate::auth;
use crate::components::icon::Icon;
use crate::components::toast::{toast_err, toast_ok};
use crate::components::ui::{BtnVariant, Button, Input, Select, Textarea};
use crate::router::Route;

const STATUSES: [(&str, &str); 7] = [
    ("NEW", "Hồ sơ mới"),
    ("SCREENING", "Sàng lọc"),
    ("REVIEWING", "Đang duyệt"),
    ("INTERVIEW", "Phỏng vấn"),
    ("OFFER", "Mời làm việc"),
    ("HIRED", "Đã tuyển"),
    ("REJECTED", "Từ chối"),
];

const TEST_CATEGORIES: [(&str, &str); 3] = [
    ("general", "Kiến thức tổng quát"),
    ("frontend", "Frontend"),
    ("backend", "Backend"),
];

fn str_at<'a>(v: &'a Value, path: &str) -> &'a str {
    v.pointer(path).and_then(|x| x.as_str()).unwrap_or("")
}

fn origin() -> String {
    web_sys::window()
        .and_then(|w| w.location().origin().ok())
        .unwrap_or_default()
}

#[component]
pub fn ApplicationDetail(id: String) -> Element {
    let mut app = use_signal(|| None::<Value>);
    let mut comments = use_signal(|| Vec::<Value>::new());
    let mut tests = use_signal(|| Vec::<Value>::new());
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);
    let mut reload = use_signal(|| 0);

    let mut notes = use_signal(String::new);
    let mut eval_score = use_signal(String::new);
    let mut saving = use_signal(|| false);
    let mut analyzing = use_signal(|| false);

    let mut status = use_signal(String::new);
    let mut offer_salary = use_signal(String::new);
    let mut offer_benefits = use_signal(String::new);
    let mut offering = use_signal(|| false);
    let mut offer_updating = use_signal(|| false);

    let mut test_category = use_signal(|| "general".to_string());
    let mut testing = use_signal(|| false);

    let mut comment_text = use_signal(String::new);
    let mut commenting = use_signal(|| false);

    let id_fetch = id.clone();
    use_effect(move || {
        let id = id_fetch.clone();
        let mut app = app;
        let mut comments = comments;
        let mut tests = tests;
        let mut error = error;
        let mut loading = loading;
        let mut notes = notes;
        let mut eval_score = eval_score;
        let mut status = status;
        let _ = reload();
        spawn(async move {
            loading.set(true);
            match api::get_json::<Value>(&format!("/applications/{id}")).await {
                Ok(a) => {
                    notes.set(str_at(&a, "/notes").to_string());
                    eval_score.set(
                        a.get("evaluationScore")
                            .and_then(|v| v.as_f64())
                            .map(|v| v.to_string())
                            .unwrap_or_default(),
                    );
                    status.set(str_at(&a, "/status").to_string());
                    app.set(Some(a));
                    error.set(None);
                }
                Err(e) => error.set(Some(e.message)),
            }
            if let Ok(v) = api::get_json::<Vec<Value>>(&format!("/comments/application/{id}")).await
            {
                comments.set(v);
            }
            if let Ok(v) = api::get_json::<Vec<Value>>(&format!("/tests/application/{id}")).await {
                tests.set(v);
            }
            loading.set(false);
        });
    });

    let id_save = id.clone();
    let save = move |_| {
        let body = json!({
            "notes": notes.read().clone(),
            "evaluationScore": eval_score.read().parse::<f64>().ok(),
        });
        saving.set(true);
        let id_save = id_save.clone();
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

    let id_analyze = id.clone();
    let analyze = move |_| {
        analyzing.set(true);
        let id_analyze = id_analyze.clone();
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

    let id_status = id.clone();
    let change_status = move |new_status: String| {
        let id = id_status.clone();
        spawn(async move {
            match api::put_json::<Value>(
                &format!("/applications/{id}/status"),
                &json!({ "status": new_status }),
            )
            .await
            {
                Ok(_) => {
                    toast_ok("Đã cập nhật trạng thái");
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
        });
    };

    let id_offer = id.clone();
    let create_offer = move |_| {
        let salary = offer_salary.read().parse::<f64>().ok();
        let Some(salary) = salary.filter(|s| *s > 0.0) else {
            toast_err("Nhập lương đề nghị hợp lệ");
            return;
        };
        let benefits = offer_benefits.read().clone();
        offering.set(true);
        let id_offer = id_offer.clone();
        spawn(async move {
            match api::post_json::<Value>(
                "/offers",
                &json!({
                    "applicationId": id_offer,
                    "salaryOffered": salary,
                    "benefits": if benefits.is_empty() { Value::Null } else { Value::String(benefits) },
                }),
            )
            .await
            {
                Ok(_) => {
                    toast_ok("Đã gửi offer");
                    offer_salary.set(String::new());
                    offer_benefits.set(String::new());
                    reload.set(reload() + 1);
                }
                Err(e) => toast_err(e.message),
            }
            offering.set(false);
        });
    };

    let update_offer: Rc<dyn Fn(&'static str)> = {
        let id = id.clone();
        let offer_updating = offer_updating;
        let reload = reload;
        Rc::new(move |new_status: &'static str| {
            let mut offer_updating = offer_updating;
            let mut reload = reload;
            offer_updating.set(true);
            let id = id.clone();
            spawn(async move {
                match api::put_json::<Value>(
                    &format!("/applications/{id}/offer-status"),
                    &json!({ "status": new_status }),
                )
                .await
                {
                    Ok(v) => {
                        if let Some(p) = v.get("temporaryPassword").and_then(|x| x.as_str()) {
                            toast_ok(&format!(
                                "Đã nhận việc — mật khẩu tạm (chỉ hiện 1 lần): {p}"
                            ));
                        } else {
                            toast_ok("Đã cập nhật offer");
                        }
                        reload.set(reload() + 1);
                    }
                    Err(e) => toast_err(e.message),
                }
                offer_updating.set(false);
            });
        })
    };

    let id_comment = id.clone();
    let add_comment = move |_| {
        let content = comment_text.read().clone();
        if content.trim().is_empty() {
            toast_err("Nhập nội dung bình luận");
            return;
        }
        commenting.set(true);
        let id = id_comment.clone();
        spawn(async move {
            match api::post_json::<Value>(
                "/comments",
                &json!({ "applicationId": id, "content": content }),
            )
            .await
            {
                Ok(_) => {
                    comment_text.set(String::new());
                    if let Ok(v) =
                        api::get_json::<Vec<Value>>(&format!("/comments/application/{id}")).await
                    {
                        comments.set(v);
                    }
                    toast_ok("Đã gửi bình luận");
                }
                Err(e) => toast_err(e.message),
            }
            commenting.set(false);
        });
    };

    let id_test = id.clone();
    let create_test = move |_| {
        let cat = test_category.read().clone();
        let url = format!("{}/portal/test?category={}", origin(), cat);
        testing.set(true);
        let id = id_test.clone();
        spawn(async move {
            match api::post_json::<Value>("/tests", &json!({ "applicationId": id, "testUrl": url }))
                .await
            {
                Ok(_) => {
                    toast_ok("Đã tạo assessment");
                    if let Ok(v) =
                        api::get_json::<Vec<Value>>(&format!("/tests/application/{id}")).await
                    {
                        tests.set(v);
                    }
                }
                Err(e) => toast_err(e.message),
            }
            testing.set(false);
        });
    };

    let delete_comment: Rc<dyn Fn(String)> = {
        let id = id.clone();
        let comments = comments;
        Rc::new(move |comment_id: String| {
            let mut comments = comments;
            let id = id.clone();
            spawn(async move {
                match api::delete_json::<Value>(&format!("/comments/{comment_id}")).await {
                    Ok(_) => {
                        if let Ok(v) =
                            api::get_json::<Vec<Value>>(&format!("/comments/application/{id}"))
                                .await
                        {
                            comments.set(v);
                        }
                        toast_ok("Đã xoá bình luận");
                    }
                    Err(e) => toast_err(e.message),
                }
            });
        })
    };

    let app_val = app.read().clone();
    let error_val = error.read().clone();
    let comments_val = comments.read().clone();
    let tests_val = tests.read().clone();
    let user_id = auth::load_user()
        .as_ref()
        .and_then(|u| u.get("id"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();

    rsx! {
        DashboardShell {
            div { style: "display:flex;align-items:center;gap:12px;flex-wrap:wrap;",
                Link { to: Route::Pipeline {}, class: "btn btn-secondary", "← Pipeline" }
                h1 { class: "page-title", style: "margin:0;", "Hồ sơ ứng tuyển" }
            }
            div { class: "hint", "Application ID: {id}" }
            if loading() {
                div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải hồ sơ..." } }
            }
            if let Some(e) = error_val { div { class: "error", "{e}" } }

            if let Some(a) = app_val {
                {
                    let candidate_id = str_at(&a, "/candidate/id").to_string();
                    let candidate_name = a.pointer("/candidate/fullName").and_then(|v| v.as_str()).unwrap_or("Ứng viên").to_string();
                    let email = str_at(&a, "/candidate/email").to_string();
                    let phone = a.pointer("/candidate/phone").and_then(|v| v.as_str()).unwrap_or("-").to_string();
                    let job_id = str_at(&a, "/job/id").to_string();
                    let job_title = a.pointer("/job/title").and_then(|v| v.as_str()).unwrap_or("-").to_string();
                    let applied = fmt_date(a.get("appliedAt").and_then(|v| v.as_str()).map(str::to_string));
                    let ai_score = a.get("aiMatchingScore").and_then(|v| v.as_f64());
                    let ai_analysis = a.get("aiAnalysis").cloned().unwrap_or(Value::Null);
                    let offer = a.get("offer").cloned().unwrap_or(Value::Null);
                    let has_offer = !offer.is_null();
                    let offer_status = str_at(&offer, "/status").to_string();
                    let offer_salary_v = offer.get("salaryOffered").and_then(|v| v.as_f64());
                    let offer_benefits_v = str_at(&offer, "/benefits").to_string();
                    let ai_label = match ai_score {
                        Some(s) => format!("AI Match: {s:.0}%"),
                        None => "AI: Chưa phân tích".to_string(),
                    };
                    let cv_href = if candidate_id.is_empty() {
                        String::new()
                    } else {
                        format!("{}/candidates/{}/view-cv", api::api_base(), candidate_id)
                    };
                    let strengths: Vec<String> = ai_analysis.get("strengths").and_then(|v| v.as_array()).map(|arr| arr.iter().filter_map(|x| x.as_str().map(str::to_string)).collect()).unwrap_or_default();
                    let weaknesses: Vec<String> = ai_analysis.get("weaknesses").and_then(|v| v.as_array()).map(|arr| arr.iter().filter_map(|x| x.as_str().map(str::to_string)).collect()).unwrap_or_default();
                    let questions: Vec<String> = ai_analysis.get("interviewQuestions").and_then(|v| v.as_array()).map(|arr| arr.iter().filter_map(|x| x.as_str().map(str::to_string)).collect()).unwrap_or_default();
                    let summary = str_at(&ai_analysis, "/summary").to_string();
                    let status_val = status.read().clone();
                    let offer_badge = if offer_status == "ACCEPTED" { "badge badge-success" } else if offer_status == "REJECTED" { "badge badge-danger" } else { "badge badge-warning" };
                    let offer_status_label = match offer_status.as_str() {
                        "ACCEPTED" => "Đã chấp nhận",
                        "REJECTED" => "Đã từ chối",
                        _ => "Chờ phản hồi",
                    };
                    rsx! {
                        div { style: "display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;align-items:center;",
                            span { class: "badge badge-info", "{status_val}" }
                            if !job_id.is_empty() {
                                Link { to: Route::JobDetail { id: job_id.clone() }, class: "btn btn-ghost", "Xem tin tuyển dụng →" }
                            }
                            if !cv_href.is_empty() {
                                a { href: "{cv_href}", target: "_blank", rel: "noopener", class: "btn btn-secondary", "Xem CV" }
                            }
                        }

                        div { class: "appdetail-grid", style: "margin-top:16px;",
                            // ---------- LEFT ----------
                            div {
                                div { class: "card", style: "max-width:none;",
                                    div { class: "card-title", "{candidate_name}" }
                                    div { class: "hint", "Email: {email}" }
                                    div { class: "hint", "SĐT: {phone}" }
                                    div { class: "hint", "Vị trí: {job_title}" }
                                    div { class: "hint", "Ngày nộp: {applied}" }
                                    div { class: "field", style: "margin-top:14px;",
                                        span { class: "label", "Trạng thái hồ sơ" }
                                        select {
                                            class: "input",
                                            value: "{status_val}",
                                            onchange: move |e: FormEvent| change_status(e.value()),
                                            for (v, l) in STATUSES {
                                                option { value: "{v}", selected: v == status_val, "{l}" }
                                            }
                                        }
                                    }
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

                                div { class: "card", style: "max-width:none; margin-top:14px;",
                                    div { class: "card-title", style: "font-size:16px;", "Thảo luận nội bộ ({comments_val.len()})" }
                                    div { style: "display:flex;flex-direction:column;gap:10px;margin-top:10px;",
                                        if comments_val.is_empty() {
                                            div { class: "hint", "Chưa có bình luận." }
                                        }
                                        for c in comments_val {
                                            {
                                                let cid = str_at(&c, "/id").to_string();
                                                let author = c.pointer("/user/fullName").and_then(|v| v.as_str()).filter(|s| !s.is_empty()).or_else(|| c.pointer("/user/email").and_then(|v| v.as_str())).unwrap_or("User").to_string();
                                                let content = str_at(&c, "/content").to_string();
                                                let created = fmt_datetime(c.get("createdAt").and_then(|v| v.as_str()).map(str::to_string));
                                                let own = str_at(&c, "/user/id") == user_id.as_str();
                                                let cid_del = cid.clone();
                                                let delete_comment = delete_comment.clone();
                                                rsx! {
                                                    div { key: "{cid}", style: "padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--surface-2);",
                                                        div { style: "display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;",
                                                            span { style: "font-weight:800;font-size:12px;", "{author}" }
                                                            div { style: "display:flex;gap:8px;align-items:center;",
                                                                span { class: "hint", style: "margin:0;", "{created}" }
                                                                if own {
                                                                    button { class: "link-btn", r#type: "button", onclick: move |_| delete_comment(cid_del.clone()), "Xoá" }
                                                                }
                                                            }
                                                        }
                                                        div { class: "hint", style: "color:var(--fg);", "{content}" }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                    textarea {
                                        class: "input",
                                        style: "margin-top:10px;min-height:80px;",
                                        placeholder: "Viết phản hồi hoặc ghi chú...",
                                        value: "{comment_text}",
                                        oninput: move |e| comment_text.set(e.value()),
                                    }
                                    button { class: "btn btn-primary", style: "margin-top:8px;", disabled: commenting(), onclick: add_comment, "Gửi bình luận" }
                                }
                            }

                            // ---------- RIGHT ----------
                            div {
                                div { class: "card", style: "max-width:none;",
                                    div { class: "card-title", style: "font-size:16px;", "{ai_label}" }
                                    if ai_analysis.is_null() {
                                        div { class: "hint", "Chưa có kết quả phân tích. Nhấn nút bên dưới để chạy AI." }
                                    } else if summary.is_empty() && strengths.is_empty() {
                                        pre {
                                            style: "margin-top:10px; max-height:220px; overflow:auto; font-size:11px; color:var(--muted); background:#0b0b0c; border:1px solid var(--line); border-radius:10px; padding:10px; white-space:pre-wrap;",
                                            "{serde_json::to_string_pretty(&ai_analysis).unwrap_or_default()}"
                                        }
                                    } else {
                                        if !summary.is_empty() {
                                            p { class: "hint", style: "font-style:italic;color:var(--fg);", "\"{summary}\"" }
                                        }
                                        if !strengths.is_empty() {
                                            div { class: "label", style: "margin-top:10px;", "Ưu điểm" }
                                            for s in strengths {
                                                div { class: "hint", style: "display:flex;gap:6px;align-items:flex-start;", Icon { name: "check", class: "icon icon-xs", } span { "{s}" } }
                                            }
                                        }
                                        if !weaknesses.is_empty() {
                                            div { class: "label", style: "margin-top:10px;", "Cần cải thiện" }
                                            for s in weaknesses {
                                                div { class: "hint", style: "display:flex;gap:6px;align-items:flex-start;", Icon { name: "x", class: "icon icon-xs", } span { "{s}" } }
                                            }
                                        }
                                        if !questions.is_empty() {
                                            div { class: "label", style: "margin-top:10px;", "Câu hỏi gợi ý" }
                                            for q in questions {
                                                div { class: "hint", "• {q}" }
                                            }
                                        }
                                    }
                                    button {
                                        class: "btn btn-secondary",
                                        style: "margin-top:10px; width:100%;",
                                        disabled: analyzing(),
                                        onclick: analyze,
                                        Icon { name: "zap", class: "icon icon-xs" }
                                        "Phân tích AI"
                                    }
                                }

                                div { class: "card", style: "max-width:none; margin-top:14px;",
                                    div { class: "card-title", style: "font-size:16px;", "Thư mời Offer" }
                                    if has_offer {
                                        div { style: "margin-top:8px;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--surface-2);",
                                            div { class: "label", "Lương đề nghị" }
                                            div { style: "font-size:22px;font-weight:900;", "{crate::types::format_vnd(offer_salary_v.unwrap_or(0.0))}" }
                                            if !offer_benefits_v.is_empty() {
                                                div { class: "hint", "{offer_benefits_v}" }
                                            }
                                            div { style: "margin-top:8px;", span { class: "{offer_badge}", "{offer_status_label}" } }
                                        }
                                        if offer_status == "PENDING" || offer_status.is_empty() {
                                            div { style: "display:flex;gap:8px;margin-top:10px;",
                                                button { class: "btn btn-primary", style: "flex:1;", disabled: offer_updating(), onclick: { let f = update_offer.clone(); move |_| f("ACCEPTED") }, "Chấp nhận" }
                                                button { class: "btn btn-danger", style: "flex:1;", disabled: offer_updating(), onclick: { let f = update_offer.clone(); move |_| f("REJECTED") }, "Từ chối" }
                                            }
                                        }
                                    } else {
                                        div { style: "margin-top:8px;",
                                            Input { label: Some("Lương đề nghị (VND)".to_string()), r#type: "number".to_string(), value: "{offer_salary}", placeholder: "Vd: 25000000".to_string(), onchange: move |e: FormEvent| offer_salary.set(e.value()) }
                                            Textarea { label: Some("Phúc lợi".to_string()), value: "{offer_benefits}", placeholder: "BHYT, thưởng 13 tháng...".to_string(), onchange: move |e: FormEvent| offer_benefits.set(e.value()) }
                                            Button { variant: BtnVariant::Primary, disabled: offering(), onclick: create_offer, "Tạo & gửi Offer" }
                                        }
                                    }
                                }

                                div { class: "card", style: "max-width:none; margin-top:14px;",
                                    div { class: "card-title", style: "font-size:16px;", "Assessment" }
                                    if tests_val.is_empty() {
                                        div { style: "margin-top:8px;",
                                            Select {
                                                label: Some("Chủ đề".to_string()),
                                                value: "{test_category}",
                                                options: TEST_CATEGORIES.iter().map(|(v, l)| (v.to_string(), l.to_string())).collect(),
                                                onchange: move |e: FormEvent| test_category.set(e.value()),
                                            }
                                            Button { variant: BtnVariant::Primary, disabled: testing(), onclick: create_test, "Tạo Assessment" }
                                        }
                                    } else {
                                        for t in tests_val {
                                            {
                                                let tid = str_at(&t, "/id").to_string();
                                                let tstatus = str_at(&t, "/status").to_string();
                                                let score = t.get("score").and_then(|v| v.as_f64());
                                                let created = fmt_date(t.get("createdAt").and_then(|v| v.as_str()).map(str::to_string));
                                                let link = format!("{}/portal/test?test={}", origin(), tid);
                                                rsx! {
                                                    div { key: "{tid}", style: "margin-top:8px;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--surface-2);",
                                                        div { style: "display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;",
                                                            span { class: "hint", style: "margin:0;",
                                                                if tstatus == "COMPLETED" { "Đã hoàn thành — {score.unwrap_or(0.0):.0} điểm" } else { "Trạng thái: {tstatus}" }
                                                            }
                                                            span { class: "hint", style: "margin:0;", "{created}" }
                                                        }
                                                        a { href: "{link}", target: "_blank", rel: "noopener", class: "btn btn-secondary", style: "margin-top:8px;width:100%;text-align:center;", "Mở link làm bài →" }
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
        }
    }
}
