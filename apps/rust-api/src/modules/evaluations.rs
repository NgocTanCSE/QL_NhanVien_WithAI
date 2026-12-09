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

//! Evaluations module — port 5 endpoint từ `apps/backend/src/modules/evaluations/*`.
//! Giữ nguyên path + envelope + roles theo `docs/rust/api-contract.md`.
//!
//! overallScore = round2((skillsScore + attitudeScore + englishScore) / 3) — giống
//! `parseFloat(avg.toFixed(2))` trong evaluations.service.ts.

use axum::extract::{OriginalUri, Path, State};
use axum::routing::{get, post, put};
use axum::{Json, Router};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::db::models::{self, Evaluation};
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/evaluations", post(create))
        .route(
            "/evaluations/application/{applicationId}",
            get(by_application),
        )
        .route(
            "/evaluations/application/{applicationId}/average",
            get(average),
        )
        .route("/evaluations/{id}", put(update).delete(remove))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CreateEvaluationDto {
    application_id: String,
    interviewer_id: String,
    skills_score: i32,
    attitude_score: i32,
    english_score: i32,
    #[serde(default)]
    note: Option<String>,
    is_passed: bool,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct UpdateEvaluationDto {
    #[serde(default)]
    skills_score: Option<i32>,
    #[serde(default)]
    attitude_score: Option<i32>,
    #[serde(default)]
    english_score: Option<i32>,
    #[serde(default)]
    note: Option<String>,
    #[serde(default)]
    is_passed: Option<bool>,
}

/// (x * 100).round() / 100 — tương đương `parseFloat(x.toFixed(2))` cho giá trị dương.
fn round2(x: f64) -> f64 {
    (x * 100.0).round() / 100.0
}

fn score_error(name: &str) -> AppError {
    AppError::bad_request(format!("{name} must be between 1 and 5"))
}

fn validate_score(name: &str, v: i32) -> Result<(), AppError> {
    if (1..=5).contains(&v) {
        Ok(())
    } else {
        Err(score_error(name))
    }
}

fn evaluation_json(e: &Evaluation, interviewer_email: Option<&str>) -> Value {
    let mut v = json!({
        "id": e.id,
        "applicationId": e.application_id,
        "interviewerId": e.interviewer_id,
        "skillsScore": e.skills_score,
        "attitudeScore": e.attitude_score,
        "englishScore": e.english_score,
        "overallScore": e.overall_score,
        "note": e.note,
        "isPassed": e.is_passed,
        "createdAt": models::iso(e.created_at),
    });
    if let Some(email) = interviewer_email {
        v["interviewer"] = json!({ "id": e.interviewer_id, "email": email });
    }
    v
}

async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<CreateEvaluationDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR", "INTERVIEWER"])?;
    if dto.application_id.trim().is_empty() {
        return Err(AppError::bad_request("applicationId should not be empty"));
    }
    if dto.interviewer_id.trim().is_empty() {
        return Err(AppError::bad_request("interviewerId should not be empty"));
    }
    validate_score("skillsScore", dto.skills_score)?;
    validate_score("attitudeScore", dto.attitude_score)?;
    validate_score("englishScore", dto.english_score)?;

    let overall = round2((dto.skills_score + dto.attitude_score + dto.english_score) as f64 / 3.0);
    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().naive_utc();
    let e: Evaluation = sqlx::query_as(
        "INSERT INTO evaluations (id, application_id, interviewer_id, skills_score, \
         attitude_score, english_score, overall_score, note, is_passed, created_at) \
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) \
         RETURNING id, application_id, interviewer_id, skills_score, attitude_score, \
         english_score, overall_score, note, is_passed, created_at",
    )
    .bind(&id)
    .bind(&dto.application_id)
    .bind(&dto.interviewer_id)
    .bind(dto.skills_score)
    .bind(dto.attitude_score)
    .bind(dto.english_score)
    .bind(overall)
    .bind(&dto.note)
    .bind(dto.is_passed)
    .bind(now)
    .fetch_one(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), evaluation_json(&e, None)))
}

#[derive(sqlx::FromRow)]
struct EvaluationWithInterviewer {
    id: String,
    application_id: String,
    interviewer_id: String,
    skills_score: i32,
    attitude_score: i32,
    english_score: i32,
    overall_score: f64,
    note: Option<String>,
    is_passed: bool,
    created_at: chrono::NaiveDateTime,
    email: String,
}

async fn by_application(
    State(state): State<AppState>,
    user: AuthUser,
    Path(application_id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR", "INTERVIEWER"])?;
    let rows: Vec<EvaluationWithInterviewer> = sqlx::query_as(
        "SELECT e.id, e.application_id, e.interviewer_id, e.skills_score, e.attitude_score, \
         e.english_score, e.overall_score, e.note, e.is_passed, e.created_at, u.email \
         FROM evaluations e JOIN users u ON u.id = e.interviewer_id \
         WHERE e.application_id = $1 ORDER BY e.created_at",
    )
    .bind(&application_id)
    .fetch_all(&state.db)
    .await?;
    let data: Vec<Value> = rows
        .iter()
        .map(|r| {
            let e = Evaluation {
                id: r.id.clone(),
                application_id: r.application_id.clone(),
                interviewer_id: r.interviewer_id.clone(),
                skills_score: r.skills_score,
                attitude_score: r.attitude_score,
                english_score: r.english_score,
                overall_score: r.overall_score,
                note: r.note.clone(),
                is_passed: r.is_passed,
                created_at: r.created_at,
            };
            evaluation_json(&e, Some(&r.email))
        })
        .collect();
    Ok(ok(&uri.to_string(), data))
}

async fn average(
    State(state): State<AppState>,
    user: AuthUser,
    Path(application_id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR", "INTERVIEWER"])?;
    let row: Option<(i64, f64)> = sqlx::query_as(
        "SELECT count(*)::bigint, coalesce(avg(overall_score), 0) \
         FROM evaluations WHERE application_id = $1",
    )
    .bind(&application_id)
    .fetch_optional(&state.db)
    .await?;
    // count(*) luôn trả 1 row; guard cho case edge.
    let Some((count, avg)) = row else {
        return Ok(ok(&uri.to_string(), json!({ "count": 0, "average": 0 })));
    };
    if count == 0 {
        return Ok(ok(&uri.to_string(), json!({ "count": 0, "average": 0 })));
    }
    Ok(ok(
        &uri.to_string(),
        json!({ "count": count, "average": round2(avg) }),
    ))
}

async fn update(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<UpdateEvaluationDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR", "INTERVIEWER"])?;
    if let Some(v) = dto.skills_score {
        validate_score("skillsScore", v)?;
    }
    if let Some(v) = dto.attitude_score {
        validate_score("attitudeScore", v)?;
    }
    if let Some(v) = dto.english_score {
        validate_score("englishScore", v)?;
    }

    let existing: Option<Evaluation> = sqlx::query_as(
        "SELECT id, application_id, interviewer_id, skills_score, attitude_score, \
         english_score, overall_score, note, is_passed, created_at \
         FROM evaluations WHERE id = $1",
    )
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    let Some(existing) = existing else {
        return Err(AppError::not_found("Đánh giá không tồn tại"));
    };

    // Tích hợp lại overallScore khi một trong 3 điểm thay đổi (giống service).
    let overall = if dto.skills_score.is_some()
        || dto.attitude_score.is_some()
        || dto.english_score.is_some()
    {
        let skills = dto.skills_score.unwrap_or(existing.skills_score);
        let attitude = dto.attitude_score.unwrap_or(existing.attitude_score);
        let english = dto.english_score.unwrap_or(existing.english_score);
        round2((skills + attitude + english) as f64 / 3.0)
    } else {
        existing.overall_score
    };

    let row: Option<Evaluation> = sqlx::query_as(
        "UPDATE evaluations SET \
         skills_score = COALESCE($2, skills_score), \
         attitude_score = COALESCE($3, attitude_score), \
         english_score = COALESCE($4, english_score), \
         overall_score = $5, \
         note = COALESCE($6, note), \
         is_passed = COALESCE($7, is_passed) \
         WHERE id = $1 \
         RETURNING id, application_id, interviewer_id, skills_score, attitude_score, \
         english_score, overall_score, note, is_passed, created_at",
    )
    .bind(&id)
    .bind(dto.skills_score)
    .bind(dto.attitude_score)
    .bind(dto.english_score)
    .bind(overall)
    .bind(&dto.note)
    .bind(dto.is_passed)
    .fetch_optional(&state.db)
    .await?;
    let e = row.expect("evaluation checked above");
    Ok(ok(&uri.to_string(), evaluation_json(&e, None)))
}

async fn remove(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM evaluations WHERE id = $1")
        .bind(&id)
        .fetch_optional(&state.db)
        .await?;
    if existing.is_none() {
        return Err(AppError::not_found("Đánh giá không tồn tại"));
    }
    let row: Option<Evaluation> = sqlx::query_as(
        "DELETE FROM evaluations WHERE id = $1 \
         RETURNING id, application_id, interviewer_id, skills_score, attitude_score, \
         english_score, overall_score, note, is_passed, created_at",
    )
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    let e = row.expect("evaluation checked above");
    Ok(ok(&uri.to_string(), evaluation_json(&e, None)))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round2_matches_tofixed() {
        assert_eq!(round2(4.0_f64), 4.0);
        assert_eq!(round2(14.0_f64 / 3.0), 4.67);
        assert_eq!(round2(13.0_f64 / 3.0), 4.33);
        assert_eq!(round2(2.0_f64 / 3.0 * 100.0), 66.67);
    }

    #[test]
    fn validate_score_bounds() {
        assert!(validate_score("s", 1).is_ok());
        assert!(validate_score("s", 5).is_ok());
        assert!(validate_score("s", 0).is_err());
        assert!(validate_score("s", 6).is_err());
    }
}
