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

//! Interviews module — port 6 endpoint từ `apps/backend/src/modules/interviews/*`.
//! Giữ nguyên path + envelope + roles theo `docs/rust/api-contract.md`.
//!
//! Ghi chú: enum PG cast `::text` khi SELECT, `$n::text::"InterviewStatus"` khi
//! UPDATE. Mail invite chỉ log (mailer chưa port — R3) giống forgot-password.

use axum::extract::{OriginalUri, Path, Query, State};
use axum::routing::{get, put};
use axum::{Json, Router};
use chrono::{DateTime, NaiveDateTime};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::db::models::{self, enums, Application, Interview, JobPosting};
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/interviews", get(list).post(create))
        .route("/interviews/{id}", get(detail).put(update).delete(remove))
        .route("/interviews/{id}/status", put(update_status))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CreateInterviewDto {
    application_id: String,
    #[serde(default)]
    title: Option<String>,
    scheduled_at: String,
    #[serde(default)]
    format: Option<String>,
    #[serde(default)]
    meeting_link: Option<String>,
    #[serde(default)]
    interviewer_ids: Option<Vec<String>>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct UpdateInterviewDto {
    #[serde(default)]
    title: Option<String>,
    #[serde(default)]
    scheduled_at: Option<String>,
    #[serde(default)]
    format: Option<String>,
    #[serde(default)]
    meeting_link: Option<String>,
    #[serde(default)]
    notes: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct UpdateInterviewStatusDto {
    status: String,
}

fn ts(dt: &NaiveDateTime) -> String {
    models::iso(*dt)
}

fn parse_dt(s: &str) -> Result<NaiveDateTime, AppError> {
    let s = s.trim();
    if let Ok(dt) = DateTime::parse_from_rfc3339(s) {
        return Ok(dt.naive_utc());
    }
    if let Ok(dt) = NaiveDateTime::parse_from_str(s, "%Y-%m-%dT%H:%M:%S") {
        return Ok(dt);
    }
    if let Ok(dt) = NaiveDateTime::parse_from_str(s, "%Y-%m-%d %H:%M:%S") {
        return Ok(dt);
    }
    Err(AppError::bad_request(
        "scheduledAt must be a valid ISO 8601 date string",
    ))
}

/// Các cột ứng viên cần cho include (bỏ cv_binary — contract §10: BYTEA không JSON).
#[derive(Debug, Clone, sqlx::FromRow)]
struct CandidateRow {
    id: String,
    full_name: String,
    phone: Option<String>,
    email: String,
    cv_url: Option<String>,
    google_id: Option<String>,
    avatar_url: Option<String>,
    skills: sqlx::types::Json<Value>,
    expected_salary: Option<f64>,
    source: String,
    is_blacklisted: bool,
    blacklist_reason: Option<String>,
    deleted_at: Option<NaiveDateTime>,
    created_at: NaiveDateTime,
    updated_at: NaiveDateTime,
    is_email_verified: bool,
    email_verification_token: Option<String>,
    email_verification_expires: Option<NaiveDateTime>,
}

#[derive(Debug, Clone, sqlx::FromRow)]
struct AssignmentRow {
    interview_id: String,
    user_id: String,
    is_primary_interviewer: bool,
    email: String,
    role: String,
}

fn candidate_json(c: &CandidateRow) -> Value {
    json!({
        "id": c.id,
        "fullName": c.full_name,
        "phone": c.phone,
        "email": c.email,
        "cvUrl": c.cv_url,
        "googleId": c.google_id,
        "avatarUrl": c.avatar_url,
        "skills": c.skills.0,
        "expectedSalary": c.expected_salary,
        "source": c.source,
        "isBlacklisted": c.is_blacklisted,
        "blacklistReason": c.blacklist_reason,
        "deletedAt": c.deleted_at.map(|d| ts(&d)),
        "createdAt": ts(&c.created_at),
        "updatedAt": ts(&c.updated_at),
        "isEmailVerified": c.is_email_verified,
        "emailVerificationToken": c.email_verification_token,
        "emailVerificationExpires": c.email_verification_expires.map(|d| ts(&d)),
    })
}

fn job_json(j: &JobPosting) -> Value {
    json!({
        "id": j.id,
        "title": j.title,
        "description": j.description,
        "salaryMin": j.salary_min,
        "salaryMax": j.salary_max,
        "department": j.department,
        "headcount": j.headcount,
        "status": j.status,
        "isFeatured": j.is_featured,
        "publicLink": j.public_link,
        "deadline": j.deadline.map(|d| ts(&d)),
        "createdById": j.created_by_id,
        "deletedAt": j.deleted_at.map(|d| ts(&d)),
        "createdAt": ts(&j.created_at),
        "updatedAt": ts(&j.updated_at),
        "hiredCount": j.hired_count,
    })
}

fn application_json(a: &Application, c: &CandidateRow, j: &JobPosting) -> Value {
    json!({
        "id": a.id,
        "candidateId": a.candidate_id,
        "jobId": a.job_id,
        "status": a.status,
        "aiMatchingScore": a.ai_matching_score,
        "aiAnalysis": a.ai_analysis.as_ref().map(|v| v.0.clone()),
        "evaluationScore": a.evaluation_score,
        "isTalentPool": a.is_talent_pool,
        "notes": a.notes,
        "deletedAt": a.deleted_at.map(|d| ts(&d)),
        "appliedAt": ts(&a.applied_at),
        "lastActionAt": ts(&a.last_action_at),
        "updatedAt": ts(&a.updated_at),
        "candidate": candidate_json(c),
        "job": job_json(j),
    })
}

fn interview_json(i: &Interview) -> Value {
    json!({
        "id": i.id,
        "applicationId": i.application_id,
        "title": i.title,
        "scheduledAt": ts(&i.scheduled_at),
        "format": i.format,
        "meetingLink": i.meeting_link,
        "status": i.status,
        "notes": i.notes,
        "createdAt": ts(&i.created_at),
    })
}

/// application + candidate + job cho một set interview (query phụ theo plan).
async fn fetch_application_includes(
    state: &AppState,
    application_ids: &[String],
) -> Result<Vec<(Application, CandidateRow, JobPosting)>, AppError> {
    if application_ids.is_empty() {
        return Ok(Vec::new());
    }
    let apps: Vec<Application> = sqlx::query_as(
        "SELECT id, candidate_id, job_id, status::text AS status, ai_matching_score, ai_analysis, \
         evaluation_score, is_talent_pool, notes, deleted_at, applied_at, last_action_at, updated_at \
         FROM applications WHERE id = ANY($1)",
    )
    .bind(application_ids)
    .fetch_all(&state.db)
    .await?;

    let candidate_ids: Vec<String> = apps.iter().map(|a| a.candidate_id.clone()).collect();
    let job_ids: Vec<String> = apps.iter().map(|a| a.job_id.clone()).collect();

    let cands: Vec<CandidateRow> = sqlx::query_as(
        "SELECT id, full_name, phone, email, cv_url, google_id, avatar_url, skills, \
         expected_salary::float8, source::text AS source, is_blacklisted, blacklist_reason, \
         deleted_at, created_at, updated_at, is_email_verified, email_verification_token, \
         email_verification_expires \
         FROM candidates WHERE id = ANY($1)",
    )
    .bind(&candidate_ids)
    .fetch_all(&state.db)
    .await?;

    let jobs: Vec<JobPosting> = sqlx::query_as(
        "SELECT id, title, description, salary_min::float8, salary_max::float8, department, \
         headcount, status::text AS status, is_featured, public_link, deadline, created_by_id, \
         deleted_at, created_at, updated_at, hired_count \
         FROM job_postings WHERE id = ANY($1)",
    )
    .bind(&job_ids)
    .fetch_all(&state.db)
    .await?;

    let includes = apps
        .into_iter()
        .map(|a| {
            let c = cands
                .iter()
                .find(|c| c.id == a.candidate_id)
                .cloned()
                .expect("candidate for application");
            let j = jobs
                .iter()
                .find(|j| j.id == a.job_id)
                .cloned()
                .expect("job for application");
            (a, c, j)
        })
        .collect();
    Ok(includes)
}

/// assignments cho một set interview. `with_user_id`: detail cần user.id,
/// list chỉ cần user {email, role}.
async fn fetch_assignments(
    state: &AppState,
    interview_ids: &[String],
) -> Result<Vec<AssignmentRow>, AppError> {
    if interview_ids.is_empty() {
        return Ok(Vec::new());
    }
    let rows: Vec<AssignmentRow> = sqlx::query_as(
        "SELECT ia.interview_id, ia.user_id, ia.is_primary_interviewer, u.email, u.role::text AS role \
         FROM interviewer_assignments ia JOIN users u ON u.id = ia.user_id \
         WHERE ia.interview_id = ANY($1) ORDER BY ia.user_id",
    )
    .bind(interview_ids)
    .fetch_all(&state.db)
    .await?;
    Ok(rows)
}

fn assignment_json(a: &AssignmentRow, with_user_id: bool) -> Value {
    if with_user_id {
        json!({
            "interviewId": a.interview_id,
            "userId": a.user_id,
            "isPrimaryInterviewer": a.is_primary_interviewer,
            "user": { "id": a.user_id, "email": a.email, "role": a.role },
        })
    } else {
        json!({
            "interviewId": a.interview_id,
            "userId": a.user_id,
            "isPrimaryInterviewer": a.is_primary_interviewer,
            "user": { "email": a.email, "role": a.role },
        })
    }
}

async fn list(
    State(state): State<AppState>,
    user: AuthUser,
    Query(q): Query<std::collections::HashMap<String, String>>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR", "INTERVIEWER"])?;
    let filter = q.get("applicationId").cloned();
    let rows: Vec<Interview> = sqlx::query_as(
        "SELECT id, application_id, title, scheduled_at, format::text AS format, meeting_link, \
         status::text AS status, notes, created_at \
         FROM interviews \
         WHERE ($1::text IS NULL OR application_id = $1) \
         ORDER BY scheduled_at ASC",
    )
    .bind(filter)
    .fetch_all(&state.db)
    .await?;

    let application_ids: Vec<String> = rows.iter().map(|r| r.application_id.clone()).collect();
    let includes = fetch_application_includes(&state, &application_ids).await?;
    let assignments = fetch_assignments(
        &state,
        &rows.iter().map(|r| r.id.clone()).collect::<Vec<_>>(),
    )
    .await?;

    let data: Vec<Value> = rows
        .iter()
        .map(|i| {
            let mut v = interview_json(i);
            if let Some((a, c, j)) = includes.iter().find(|(a, _, _)| a.id == i.application_id) {
                v["application"] = application_json(a, c, j);
            }
            v["assignments"] = Value::Array(
                assignments
                    .iter()
                    .filter(|a| a.interview_id == i.id)
                    .map(|a| assignment_json(a, false))
                    .collect(),
            );
            v
        })
        .collect();
    Ok(ok(&uri.to_string(), data))
}

async fn detail(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR", "INTERVIEWER"])?;
    let interview: Option<Interview> = sqlx::query_as(
        "SELECT id, application_id, title, scheduled_at, format::text AS format, meeting_link, \
         status::text AS status, notes, created_at FROM interviews WHERE id = $1",
    )
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    let Some(interview) = interview else {
        return Err(AppError::not_found("Lịch phỏng vấn không tồn tại"));
    };
    let includes =
        fetch_application_includes(&state, std::slice::from_ref(&interview.application_id)).await?;
    let assignments = fetch_assignments(&state, std::slice::from_ref(&id)).await?;

    let mut v = interview_json(&interview);
    if let Some((a, c, j)) = includes.first() {
        v["application"] = application_json(a, c, j);
    }
    v["assignments"] = Value::Array(
        assignments
            .iter()
            .map(|a| assignment_json(a, true))
            .collect(),
    );
    Ok(ok(&uri.to_string(), v))
}

async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<CreateInterviewDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    if dto.application_id.trim().is_empty() {
        return Err(AppError::bad_request("applicationId should not be empty"));
    }
    let scheduled = parse_dt(&dto.scheduled_at)?;
    let format = dto
        .format
        .unwrap_or_else(|| enums::INTERVIEW_FORMAT_ONLINE.to_string());
    if format != enums::INTERVIEW_FORMAT_ONLINE && format != enums::INTERVIEW_FORMAT_OFFLINE {
        return Err(AppError::bad_request(
            "format must be one of the following values: ONLINE, OFFLINE",
        ));
    }
    // FK integrity check thay vì 500 từ lỗi ràng buộc (deviation nhỏ so TS).
    let exists: Option<(String,)> = sqlx::query_as("SELECT id FROM applications WHERE id = $1")
        .bind(&dto.application_id)
        .fetch_optional(&state.db)
        .await?;
    if exists.is_none() {
        return Err(AppError::bad_request("Application khong ton tai"));
    }

    let id = uuid::Uuid::new_v4().to_string();
    // TS: data.title ?? 'Phỏng vấn vòng 1' (nullish-only; '' giữ nguyên).
    let title = dto.title.unwrap_or_else(|| "Phỏng vấn vòng 1".to_string());
    let now = chrono::Utc::now().naive_utc();
    let interview: Interview = sqlx::query_as(
        "INSERT INTO interviews (id, application_id, title, scheduled_at, format, meeting_link, \
         notes, created_at) \
         VALUES ($1,$2,$3,$4,$5::text::\"InterviewFormat\",$6,NULL,$7) \
         RETURNING id, application_id, title, scheduled_at, format::text AS format, meeting_link, \
         status::text AS status, notes, created_at",
    )
    .bind(&id)
    .bind(&dto.application_id)
    .bind(&title)
    .bind(scheduled)
    .bind(&format)
    .bind(&dto.meeting_link)
    .bind(now)
    .fetch_one(&state.db)
    .await?;

    if let Some(ids) = &dto.interviewer_ids {
        for uid in ids {
            if uid.trim().is_empty() {
                continue;
            }
            let _ = sqlx::query(
                "INSERT INTO interviewer_assignments (interview_id, user_id) VALUES ($1,$2) \
                 ON CONFLICT (interview_id, user_id) DO NOTHING",
            )
            .bind(&id)
            .bind(uid.trim())
            .execute(&state.db)
            .await;
        }
    }

    // Mailer chưa port (R3) — log thay vì gửi, giống forgot-password trong auth.rs.
    let includes =
        fetch_application_includes(&state, std::slice::from_ref(&interview.application_id)).await?;
    if let Some((_, c, j)) = includes.first() {
        println!(
            "[MAIL-STUB] interview invite -> to={} candidate={} job={} scheduledAt={} link={:?}",
            c.email,
            c.full_name,
            j.title,
            ts(&interview.scheduled_at),
            interview.meeting_link
        );
    }

    let mut v = interview_json(&interview);
    if let Some((a, c, j)) = includes.first() {
        v["application"] = application_json(a, c, j);
    }
    Ok(ok(&uri.to_string(), v))
}

async fn update(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<UpdateInterviewDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM interviews WHERE id = $1")
        .bind(&id)
        .fetch_optional(&state.db)
        .await?;
    if existing.is_none() {
        return Err(AppError::not_found("Lịch phỏng vấn không tồn tại"));
    }

    // Partial update kiểu TS: `...(data.title && {...})` — chuỗi rỗng bỏ qua
    // (không ghi), meetingLink/notes ghi khi field !== undefined.
    let title = dto.title.filter(|t| !t.is_empty());
    let scheduled = match &dto.scheduled_at {
        Some(s) if !s.is_empty() => Some(parse_dt(s)?),
        _ => None,
    };
    let format = match &dto.format {
        Some(f) if !f.is_empty() => {
            if f != enums::INTERVIEW_FORMAT_ONLINE && f != enums::INTERVIEW_FORMAT_OFFLINE {
                return Err(AppError::bad_request(
                    "format must be one of the following values: ONLINE, OFFLINE",
                ));
            }
            Some(f.clone())
        }
        _ => None,
    };

    // Partial update kiểu TS: chỉ ghi lại field có trong body.
    let row: Option<Interview> = sqlx::query_as(
        "UPDATE interviews SET \
         title = COALESCE($2, title), \
         scheduled_at = COALESCE($3, scheduled_at), \
         format = COALESCE($4::text::\"InterviewFormat\", format), \
         meeting_link = COALESCE($5, meeting_link), \
         notes = COALESCE($6, notes) \
         WHERE id = $1 \
         RETURNING id, application_id, title, scheduled_at, format::text AS format, \
         meeting_link, status::text AS status, notes, created_at",
    )
    .bind(&id)
    .bind(title)
    .bind(scheduled)
    .bind(format)
    .bind(&dto.meeting_link)
    .bind(&dto.notes)
    .fetch_optional(&state.db)
    .await?;
    let interview = row.expect("interview checked above");

    let includes =
        fetch_application_includes(&state, std::slice::from_ref(&interview.application_id)).await?;
    let assignments = fetch_assignments(&state, std::slice::from_ref(&id)).await?;

    let mut v = interview_json(&interview);
    if let Some((a, c, j)) = includes.first() {
        v["application"] = application_json(a, c, j);
    }
    v["assignments"] = Value::Array(
        assignments
            .iter()
            .map(|a| assignment_json(a, false))
            .collect(),
    );
    Ok(ok(&uri.to_string(), v))
}

async fn update_status(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<UpdateInterviewStatusDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    if dto.status != enums::INTERVIEW_STATUS_SCHEDULED
        && dto.status != enums::INTERVIEW_STATUS_COMPLETED
        && dto.status != enums::INTERVIEW_STATUS_CANCELLED
    {
        return Err(AppError::bad_request(
            "status must be one of the following values: SCHEDULED, COMPLETED, CANCELLED",
        ));
    }
    let row: Option<Interview> = sqlx::query_as(
        "UPDATE interviews SET status = $2::text::\"InterviewStatus\" \
         WHERE id = $1 \
         RETURNING id, application_id, title, scheduled_at, format::text AS format, \
         meeting_link, status::text AS status, notes, created_at",
    )
    .bind(&id)
    .bind(&dto.status)
    .fetch_optional(&state.db)
    .await?;
    let Some(interview) = row else {
        return Err(AppError::not_found("Lịch phỏng vấn không tồn tại"));
    };
    Ok(ok(&uri.to_string(), interview_json(&interview)))
}

async fn remove(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM interviews WHERE id = $1")
        .bind(&id)
        .fetch_optional(&state.db)
        .await?;
    if existing.is_none() {
        return Err(AppError::not_found("Lịch phỏng vấn không tồn tại"));
    }
    sqlx::query("DELETE FROM interviewer_assignments WHERE interview_id = $1")
        .bind(&id)
        .execute(&state.db)
        .await?;
    let row: Option<(String,)> =
        sqlx::query_as("DELETE FROM interviews WHERE id = $1 RETURNING id")
            .bind(&id)
            .fetch_optional(&state.db)
            .await?;
    let Some((deleted_id,)) = row else {
        return Err(AppError::not_found("Lịch phỏng vấn không tồn tại"));
    };
    Ok(ok(
        &uri.to_string(),
        json!({ "id": deleted_id, "deleted": true }),
    ))
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::{Datelike, Timelike};

    #[test]
    fn parse_dt_accepts_rfc3339() {
        let dt = parse_dt("2026-07-15T09:00:00Z").unwrap();
        assert_eq!(dt.year(), 2026);
        assert_eq!(dt.month(), 7);
        assert_eq!(dt.day(), 15);
    }

    #[test]
    fn parse_dt_accepts_offset() {
        let dt = parse_dt("2026-07-15T16:00:00+07:00").unwrap();
        assert_eq!(dt.hour(), 9);
    }

    #[test]
    fn parse_dt_accepts_naive() {
        assert!(parse_dt("2026-07-15T09:00:00").is_ok());
        assert!(parse_dt("2026-07-15 09:00:00").is_ok());
    }

    #[test]
    fn parse_dt_rejects_garbage() {
        assert!(parse_dt("khong-phai-ngay-thang").is_err());
        assert!(parse_dt("").is_err());
    }
}
