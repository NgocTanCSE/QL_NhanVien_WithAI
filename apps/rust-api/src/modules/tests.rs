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

//! Tests module — port 6 endpoint từ `apps/backend/src/modules/tests/*`.
//! Giữ nguyên path + envelope + roles theo `docs/rust/api-contract.md`.
//!
//! Quiz: `GET /tests/quiz/categories` + `/tests/quiz/:category` PUBLIC (controller
//! TS không có guard — deviation so với contract yêu cầu ADMIN/HR/INTERVIEWER).
//! Questions KHÔNG trả correctAnswer. Submit chấm server-side:
//! score = round(đúng/tổng*100), update AssessmentTest COMPLETED + completed_at.
//! Cột quiz `"correctAnswer"` giữ nguyên camelCase có quote trong SQL.

use axum::extract::{OriginalUri, Path, State};
use axum::routing::{get, post, put};
use axum::{Json, Router};
use chrono::NaiveDateTime;
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::db::models::{self, enums};
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/tests", post(create))
        .route("/tests/application/{applicationId}", get(by_application))
        .route("/tests/quiz/categories", get(quiz_categories))
        .route("/tests/quiz/{category}", get(quiz_questions))
        .route("/tests/{id}", get(get_one))
        .route("/tests/{id}/submit", put(submit_quiz))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CreateTestDto {
    application_id: String,
    #[serde(default)]
    test_url: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct QuizAnswerDto {
    question_id: String,
    answer: i32,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SubmitQuizDto {
    answers: Vec<QuizAnswerDto>,
}

#[derive(sqlx::FromRow)]
struct QuizRow {
    id: String,
    question: String,
    options: sqlx::types::Json<Value>,
}

#[derive(sqlx::FromRow)]
struct QuizAnswerRow {
    id: String,
    correct_answer: i32,
}

#[derive(sqlx::FromRow)]
struct CategoryCountRow {
    category: String,
    question_count: i32,
}

fn ts(dt: &NaiveDateTime) -> String {
    models::iso(*dt)
}

fn category_title(category: &str) -> String {
    match category {
        "frontend" => "Ky nang Frontend (React/TypeScript)".to_string(),
        "backend" => "Ky nang Backend (Rust/axum)".to_string(),
        "general" => "Kien thuc Tong quat".to_string(),
        other => other.to_string(),
    }
}

fn category_description(category: &str) -> String {
    match category {
        "frontend" => "Kiem tra kien thuc React, TypeScript va Frontend fundamentals.".to_string(),
        "backend" => "Kiem tra kien thuc Rust, axum va Database.".to_string(),
        "general" => "Kiem tra kien thuc lap trinh tong quat va tu duy logic.".to_string(),
        _ => String::new(),
    }
}

/// Port `new URL(testUrl, 'http://localhost').searchParams.get('category')` —
/// tách thủ công (không drag thêm crate url).
fn parse_category(test_url: &str) -> Option<String> {
    let query = test_url.split('?').nth(1)?.split('#').next()?;
    if query.is_empty() {
        return None;
    }
    for pair in query.split('&') {
        let mut it = pair.splitn(2, '=');
        let key = it.next().unwrap_or("");
        let value = it.next().unwrap_or("");
        if key == "category" {
            return Some(url_decode(value));
        }
    }
    None
}

fn url_decode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = String::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                out.push(v as char);
                i += 3;
                continue;
            }
        }
        if b[i] == b'+' {
            out.push(' ');
            i += 1;
            continue;
        }
        out.push(b[i] as char);
        i += 1;
    }
    out
}

/// Math.round(đúng/tổng*100) — f64::round tròn half away from zero, khớp JS ở dương.
fn compute_score(correct: i64, total: i64) -> i64 {
    ((correct as f64 / total.max(1) as f64) * 100.0).round() as i64
}

async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<CreateTestDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &[enums::USER_ROLE_ADMIN, enums::USER_ROLE_HR])?;
    if dto.application_id.trim().is_empty() {
        return Err(AppError::bad_request("applicationId should not be empty"));
    }
    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().naive_utc();
    let row: (
        String,
        String,
        String,
        Option<f64>,
        String,
        Option<NaiveDateTime>,
        NaiveDateTime,
    ) = sqlx::query_as(
        "INSERT INTO assessment_tests (id, application_id, test_url, score, status, \
             completed_at, created_at) \
             VALUES ($1,$2,$3,NULL,'NOT_STARTED'::text::\"TestStatus\",NULL,$4) \
             RETURNING id, application_id, test_url, score, status::text AS status, \
             completed_at, created_at",
    )
    .bind(&id)
    .bind(&dto.application_id)
    .bind(dto.test_url.unwrap_or_default())
    .bind(now)
    .fetch_one(&state.db)
    .await?;
    Ok(ok(
        &uri.to_string(),
        json!({
            "id": row.0,
            "applicationId": row.1,
            "testUrl": row.2,
            "score": row.3,
            "status": row.4,
            "completedAt": row.5.map(|d| ts(&d)),
            "createdAt": ts(&row.6),
        }),
    ))
}

async fn by_application(
    State(state): State<AppState>,
    user: AuthUser,
    Path(application_id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR", "INTERVIEWER"])?;
    let rows: Vec<(
        String,
        String,
        String,
        Option<f64>,
        String,
        Option<NaiveDateTime>,
        NaiveDateTime,
    )> = sqlx::query_as(
        "SELECT id, application_id, test_url, score, status::text AS status, completed_at, \
             created_at FROM assessment_tests WHERE application_id = $1 ORDER BY created_at",
    )
    .bind(&application_id)
    .fetch_all(&state.db)
    .await?;
    let data: Vec<Value> = rows
        .iter()
        .map(|r| {
            json!({
                "id": r.0,
                "applicationId": r.1,
                "testUrl": r.2,
                "score": r.3,
                "status": r.4,
                "completedAt": r.5.map(|d| ts(&d)),
                "createdAt": ts(&r.6),
            })
        })
        .collect();
    Ok(ok(&uri.to_string(), data))
}

/// PUBLIC (controller TS không guard) — categories có câu hỏi.
async fn quiz_categories(
    State(state): State<AppState>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let rows: Vec<CategoryCountRow> = sqlx::query_as(
        "SELECT category, count(*)::int AS question_count \
         FROM quiz_questions GROUP BY category ORDER BY category",
    )
    .fetch_all(&state.db)
    .await?;
    let data: Vec<Value> = rows
        .iter()
        .map(|r| {
            json!({
                "id": r.category,
                "title": category_title(&r.category),
                "description": category_description(&r.category),
                "questionCount": r.question_count,
            })
        })
        .collect();
    Ok(ok(&uri.to_string(), data))
}

/// PUBLIC — questions theo category, KHÔNG trả correctAnswer.
async fn quiz_questions(
    State(state): State<AppState>,
    Path(category): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let rows: Vec<QuizRow> = sqlx::query_as(
        "SELECT id, question, options FROM quiz_questions \
         WHERE category = $1 ORDER BY created_at ASC",
    )
    .bind(&category)
    .fetch_all(&state.db)
    .await?;
    if rows.is_empty() {
        return Err(AppError::not_found(format!(
            "Danh muc quiz '{category}' khong ton tai"
        )));
    }
    let questions: Vec<Value> = rows
        .iter()
        .map(|q| {
            json!({
                "id": q.id,
                "text": q.question,
                "options": q.options.0,
            })
        })
        .collect();
    Ok(ok(
        &uri.to_string(),
        json!({
            "id": category,
            "title": category_title(&category),
            "description": category_description(&category),
            "duration": 30,
            "questionCount": questions.len(),
            "questions": questions,
        }),
    ))
}

/// PUBLIC — ứng viên portal chưa đăng nhập; trả null nếu không tìm thấy
/// (controller TS không 404 — `findOne` trả null).
async fn get_one(
    State(state): State<AppState>,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let row: Option<(
        String,
        String,
        String,
        Option<f64>,
        String,
        Option<NaiveDateTime>,
        NaiveDateTime,
    )> = sqlx::query_as(
        "SELECT id, application_id, test_url, score, status::text AS status, completed_at, \
         created_at FROM assessment_tests WHERE id = $1",
    )
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    let data = match row {
        Some(r) => json!({
            "id": r.0,
            "applicationId": r.1,
            "testUrl": r.2,
            "score": r.3,
            "status": r.4,
            "completedAt": r.5.map(|d| ts(&d)),
            "createdAt": ts(&r.6),
        }),
        None => Value::Null,
    };
    Ok(ok(&uri.to_string(), data))
}

/// PUBLIC — server chấm điểm quiz rồi ghi score vào AssessmentTest.
/// `testId` là uuid khó đoán (capability token).
async fn submit_quiz(
    State(state): State<AppState>,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<SubmitQuizDto>,
) -> Result<Json<Value>, AppError> {
    let test: Option<(String,)> = sqlx::query_as("SELECT id FROM assessment_tests WHERE id = $1")
        .bind(&id)
        .fetch_optional(&state.db)
        .await?;
    if test.is_none() {
        return Err(AppError::not_found("Bai test khong ton tai"));
    }

    let test_url: (String,) = sqlx::query_as("SELECT test_url FROM assessment_tests WHERE id = $1")
        .bind(&id)
        .fetch_one(&state.db)
        .await?;
    let category = parse_category(&test_url.0).filter(|c| !c.is_empty());
    let Some(category) = category else {
        return Err(AppError::bad_request("Bài test chưa cấu hình category"));
    };

    let questions: Vec<QuizAnswerRow> = sqlx::query_as(
        "SELECT id, \"correctAnswer\" AS correct_answer FROM quiz_questions WHERE category = $1",
    )
    .bind(&category)
    .fetch_all(&state.db)
    .await?;
    if questions.is_empty() {
        return Err(AppError::not_found(format!(
            "Danh muc quiz '{category}' khong ton tai"
        )));
    }

    let correct = dto
        .answers
        .iter()
        .filter(|a| {
            questions
                .iter()
                .find(|q| q.id == a.question_id)
                .map(|q| q.correct_answer == a.answer)
                .unwrap_or(false)
        })
        .count() as i64;
    let total = questions.len() as i64;
    let score = compute_score(correct, total);

    let now = chrono::Utc::now().naive_utc();
    sqlx::query(
        "UPDATE assessment_tests SET score = $1, status = $2::text::\"TestStatus\", \
         completed_at = $3 WHERE id = $4",
    )
    .bind(score as f64)
    .bind(enums::TEST_STATUS_COMPLETED)
    .bind(now)
    .bind(&id)
    .execute(&state.db)
    .await?;

    Ok(ok(
        &uri.to_string(),
        json!({ "score": score, "correct": correct, "total": total }),
    ))
}

#[cfg(test)]
#[allow(clippy::module_inception)]
mod tests {
    use super::*;

    #[test]
    fn parse_category_reads_query_param() {
        assert_eq!(
            parse_category("/portal/test?test=abc&category=frontend"),
            Some("frontend".to_string())
        );
        assert_eq!(
            parse_category("/portal/test?category=backend&test=abc"),
            Some("backend".to_string())
        );
        assert_eq!(
            parse_category("http://x.test/?category=general"),
            Some("general".to_string())
        );
    }

    #[test]
    fn parse_category_missing_is_none() {
        assert_eq!(parse_category(""), None);
        assert_eq!(parse_category("/portal/test?test=abc"), None);
        assert_eq!(parse_category("/portal/test"), None);
        assert_eq!(parse_category("/portal/test?"), None);
        assert_eq!(
            parse_category("/portal/test?test=abc&category="),
            Some("".to_string())
        );
    }

    #[test]
    fn parse_category_decodes_value() {
        assert_eq!(
            parse_category("/portal/test?category=front%20end"),
            Some("front end".to_string())
        );
        assert_eq!(
            parse_category("/portal/test?category=a+b"),
            Some("a b".to_string())
        );
    }

    #[test]
    fn score_rounding_matches_math_round() {
        assert_eq!(compute_score(2, 3), 67);
        assert_eq!(compute_score(1, 2), 50);
        assert_eq!(compute_score(0, 5), 0);
        assert_eq!(compute_score(5, 5), 100);
        assert_eq!(compute_score(1, 3), 33);
    }

    #[test]
    fn category_title_falls_back_to_key() {
        assert_eq!(
            category_title("frontend"),
            "Ky nang Frontend (React/TypeScript)"
        );
        assert_eq!(category_title("khac"), "khac");
        assert!(category_description("khac").is_empty());
    }
}
