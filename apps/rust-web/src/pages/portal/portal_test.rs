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
use crate::components::layout::PublicLayout;
use crate::components::ui::{BtnVariant, Button, Progress};

fn category_from_url(url: &str) -> Option<String> {
    let q = url.split('?').nth(1)?;
    for pair in q.split('&') {
        let mut it = pair.splitn(2, '=');
        if it.next() == Some("category") {
            return it.next().map(|s| api::percent_decode(s));
        }
    }
    None
}

#[component]
pub fn PortalTest() -> Element {
    let test_id = api::query_param("test").or_else(|| api::query_param("testId"));
    let category = api::query_param("category");

    let mut quiz = use_signal(|| None::<Value>);
    let mut answers = use_signal(Vec::<Option<usize>>::new);
    let mut result = use_signal(|| None::<Value>);
    let mut error = use_signal(|| None::<String>);
    let mut loading = use_signal(|| true);

    let fetch_test = test_id.clone();
    let fetch_cat = category.clone();
    use_future(move || {
        let mut quiz = quiz;
        let mut answers = answers;
        let mut error = error;
        let mut loading = loading;
        let test_id = fetch_test.clone();
        let category = fetch_cat.clone();
        async move {
            let mut resolved: Option<String> = category.clone();
            if resolved.is_none() {
                if let Some(id) = test_id.clone() {
                    match api::get_json::<Value>(&format!("/tests/{id}")).await {
                        Ok(t) => {
                            resolved = t
                                .get("testUrl")
                                .and_then(|u| u.as_str())
                                .and_then(category_from_url);
                        }
                        Err(e) => error.set(Some(e.message)),
                    }
                }
            }
            if let Some(cat) = resolved {
                match api::get_json::<Value>(&format!("/tests/quiz/{cat}")).await {
                    Ok(q) => {
                        let n = q
                            .get("questions")
                            .and_then(|x| x.as_array())
                            .map(|a| a.len())
                            .unwrap_or(0);
                        answers.set(vec![None; n]);
                        quiz.set(Some(q));
                    }
                    Err(e) => error.set(Some(e.message)),
                }
            }
            loading.set(false);
        }
    });

    let quiz_val = quiz.read().clone();
    let result_val = result.read().clone();
    let error_val = error.read().clone();
    let answers_val = answers.read().clone();

    let questions: Vec<Value> = quiz_val
        .as_ref()
        .and_then(|q| q.get("questions"))
        .and_then(|q| q.as_array())
        .cloned()
        .unwrap_or_default();
    let total_questions = questions.len();

    let questions_for_submit = questions.clone();
    let test_id_for_submit = test_id.clone();
    let submit = move |_| {
        let ans = answers.read().clone();
        let payload: Vec<Value> = questions_for_submit
            .iter()
            .enumerate()
            .filter_map(|(i, q)| {
                let qid = q.get("id")?.as_str()?.to_string();
                let a = ans.get(i).copied().flatten()?;
                Some(json!({ "questionId": qid, "answer": a }))
            })
            .collect();
        if let Some(id) = test_id_for_submit.clone() {
            let payload_answers = payload.clone();
            spawn(async move {
                match api::put_json::<Value>(
                    &format!("/tests/{id}/submit"),
                    &json!({ "answers": payload_answers }),
                )
                .await
                {
                    Ok(v) => result.set(Some(v)),
                    Err(e) => error.set(Some(e.message)),
                }
            });
        } else {
            result.set(Some(json!({
                "answered": payload.len(),
                "total": total_questions,
                "practice": true
            })));
        }
    };

    rsx! {
        PublicLayout {
            div { class: "container",
                h1 { class: "page-title", "Bài kiểm tra năng lực" }
                p { class: "page-subtitle",
                    if let Some(cat) = category.clone() {
                        "Chủ đề: {cat}"
                    } else {
                        "Hoàn thành các câu hỏi bên dưới rồi nộp bài."
                    }
                }
                if let Some(e) = error_val {
                    div { class: "error", "{e}" }
                }
                if loading() {
                    div { class: "loading", div { class: "spinner" } span { class: "loading-label", "Đang tải đề..." } }
                } else if let Some(r) = result_val {
                    div { class: "card", style: "max-width:none;margin-top:18px;",
                        div { class: "card-title",
                            if let Some(score) = r.get("score").and_then(|s| s.as_f64()) {
                                "Kết quả: {score} điểm"
                            } else {
                                "Đã hoàn tất bài làm"
                            }
                        }
                        if let Some(correct) = r.get("correct").and_then(|s| s.as_i64()) {
                            div { class: "hint", "Số câu đúng: {correct}/" }
                            "{r.get(\"total\").and_then(|t| t.as_i64()).unwrap_or(0)}"
                        } else {
                            div { class: "hint", "Bài làm thử không được lưu điểm." }
                        }
                        Progress { value: r.get("score").and_then(|s| s.as_f64()).unwrap_or(0.0), max: 100.0 }
                    }
                } else if questions.is_empty() {
                    div { class: "empty-state",
                        div { class: "empty-state-title", "Chưa có đề" }
                        div { class: "empty-state-sub", "Mở link bài test do HR gửi để bắt đầu, hoặc chọn một chủ đề luyện tập." }
                    }
                } else {
                    for (qi, q) in questions.iter().enumerate() {
                        div { class: "card", style: "max-width:none;margin-top:14px;",
                            div { class: "card-title", style: "font-size:16px;",
                                "Câu {qi + 1}. "
                                "{q.get(\"text\").and_then(|t| t.as_str()).unwrap_or(\"\")}"
                            }
                            {
                                let opts = q.get("options").and_then(|x| x.as_array()).cloned().unwrap_or_default();
                                rsx! {
                                    for (ai, opt) in opts.iter().enumerate() {
                                        {
                                            let selected = answers_val.get(qi).copied().flatten() == Some(ai);
                                            rsx! {
                                                button {
                                                    class: if selected { "btn btn-primary" } else { "btn btn-secondary" },
                                                    style: "margin-top:8px;margin-right:8px;",
                                                    onclick: move |_| {
                                                        let mut a = answers.write();
                                                        if let Some(slot) = a.get_mut(qi) { *slot = Some(ai); }
                                                    },
                                                    "{opt.as_str().unwrap_or(\"\")}"
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    div { style: "margin-top:18px;",
                        Button {
                            variant: BtnVariant::Primary,
                            onclick: submit,
                            "Nộp bài"
                        }
                    }
                }
            }
        }
    }
}
