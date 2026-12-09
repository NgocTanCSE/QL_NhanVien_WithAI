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

//! Candidates module — port 11 endpoint từ `apps/backend/src/modules/candidates/*` (R2-A1).
//! Path/envelope/roles giữ nguyên contract (docs/rust/api-contract.md).
//! RAW route (export CSV, view-cv, download-cv) trả bytes/text/redirect trực tiếp.

use axum::body::Bytes;
use axum::extract::{OriginalUri, Path, Query, State};
use axum::http::{header, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post, put};
use axum::{Json, Router};
use chrono::{NaiveDateTime, TimeDelta, Utc};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::db::models::enums::{
    CANDIDATE_SOURCE_DIRECT, CANDIDATE_SOURCE_FACEBOOK, CANDIDATE_SOURCE_LINKEDIN,
    CANDIDATE_SOURCE_OTHER,
};
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/candidates/send-verification", post(send_verification))
        .route("/candidates/verify-email", get(verify_email))
        .route("/candidates/check-status", get(check_status))
        .route(
            "/candidates/applications-by-email",
            get(applications_by_email),
        )
        .route("/candidates", post(create))
        .route("/candidates", get(find_all))
        .route("/candidates/export/csv", get(export_csv))
        .route("/candidates/{id}/blacklist", put(blacklist))
        .route("/candidates/{id}/unblacklist", put(unblacklist))
        .route("/candidates/{id}/view-cv", get(view_cv))
        .route("/candidates/{id}/download-cv", get(download_cv))
}

/// Format timestamp kiểu JS `Date.toISOString()` (UTC): 2026-12-03T10:00:00.000Z.
fn iso(dt: &NaiveDateTime) -> String {
    dt.format("%Y-%m-%dT%H:%M:%S%.3fZ").to_string()
}

#[derive(sqlx::FromRow)]
struct CandidateRow {
    id: String,
    full_name: String,
    phone: Option<String>,
    email: String,
    cv_url: Option<String>,
    #[allow(dead_code)]
    cv_binary: Option<Vec<u8>>,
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

/// JSON ứng viên khớp Prisma output: camelCase, Bytes → base64 string (Prisma
/// serialize BYTEA thành base64 trong JSON response).
fn candidate_json(c: &CandidateRow) -> Value {
    json!({
        "id": c.id,
        "fullName": c.full_name,
        "phone": c.phone,
        "email": c.email,
        "cvUrl": c.cv_url,
        "cvBinary": c.cv_binary.as_ref().map(|b| base64_encode(b)),
        "googleId": c.google_id,
        "avatarUrl": c.avatar_url,
        "skills": c.skills.0,
        "expectedSalary": c.expected_salary,
        "source": c.source,
        "isBlacklisted": c.is_blacklisted,
        "blacklistReason": c.blacklist_reason,
        "deletedAt": c.deleted_at.map(|d| iso(&d)),
        "createdAt": iso(&c.created_at),
        "updatedAt": iso(&c.updated_at),
        "isEmailVerified": c.is_email_verified,
        "emailVerificationToken": c.email_verification_token,
        "emailVerificationExpires": c.email_verification_expires.map(|d| iso(&d)),
    })
}

/// Base64 STANDARD (RFC 4648) — dùng cho `cvBinary` trong JSON (Prisma serialize
/// BYTEA thành base64). Viết tay vì crate `base64` chưa có trong Cargo.toml.
fn base64_encode(bytes: &[u8]) -> String {
    const ALPHABET: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = *chunk.get(1).unwrap_or(&0) as u32;
        let b2 = *chunk.get(2).unwrap_or(&0) as u32;
        let n = (b0 << 16) | (b1 << 8) | b2;
        out.push(ALPHABET[(n >> 18) as usize & 63] as char);
        out.push(ALPHABET[(n >> 12) as usize & 63] as char);
        out.push(if chunk.len() > 1 {
            ALPHABET[(n >> 6) as usize & 63] as char
        } else {
            '='
        });
        out.push(if chunk.len() > 2 {
            ALPHABET[n as usize & 63] as char
        } else {
            '='
        });
    }
    out
}

async fn find_one(state: &AppState, id: &str) -> Result<Option<CandidateRow>, AppError> {
    if id.is_empty() || id == "undefined" || id == "null" {
        return Ok(None);
    }
    let row: Option<CandidateRow> = sqlx::query_as(
        "SELECT c.id, c.full_name, c.phone, c.email, c.cv_url, c.cv_binary, c.google_id, \
         c.avatar_url, c.skills, c.expected_salary::float8 AS expected_salary, \
         c.source::text AS source, c.is_blacklisted, c.blacklist_reason, c.deleted_at, \
         c.created_at, c.updated_at, c.is_email_verified, c.email_verification_token, \
         c.email_verification_expires \
         FROM candidates c WHERE c.id = $1",
    )
    .bind(id)
    .fetch_optional(&state.db)
    .await?;
    Ok(row)
}

fn text_response(status: StatusCode, body: String) -> Response {
    (
        status,
        [(header::CONTENT_TYPE, "text/plain; charset=utf-8")],
        body,
    )
        .into_response()
}

fn redirect_response(location: &str) -> Response {
    (
        StatusCode::FOUND,
        [(header::LOCATION, location.to_string())],
    )
        .into_response()
}

/// Extract field từ body linh hoạt: JSON object → lấy key; JSON string/raw text
/// → dùng nguyên (port `@Body('field')` của BE cũ chấp nhận cả 2 kiểu).
async fn extract_field(body: Bytes, key: &str) -> Result<String, AppError> {
    let text = String::from_utf8_lossy(&body).trim().to_string();
    if let Ok(v) = serde_json::from_str::<Value>(&text) {
        if let Some(s) = v.get(key).and_then(|x| x.as_str()) {
            return Ok(s.to_string());
        }
        return Err(AppError::bad_request(format!("Thiếu field '{key}'")));
    }
    if text.is_empty() {
        return Err(AppError::bad_request(format!("Thiếu field '{key}'")));
    }
    Ok(text)
}

// ---------------------------------------------------------------------
// Public endpoints
// ---------------------------------------------------------------------

#[derive(Deserialize)]
struct SendVerificationDto {
    email: String,
    #[serde(rename = "fullName")]
    full_name: Option<String>,
}

async fn send_verification(
    State(state): State<AppState>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<SendVerificationDto>,
) -> Result<Json<Value>, AppError> {
    let email = dto.email.trim().to_string();
    if email.is_empty() || !email.contains('@') {
        return Err(AppError::bad_request("Email không hợp lệ"));
    }
    let token = uuid::Uuid::new_v4().to_string();
    let expires = Utc::now().naive_utc() + TimeDelta::minutes(30);
    let id = uuid::Uuid::new_v4().to_string();
    let now = Utc::now().naive_utc();
    let _: (String,) = sqlx::query_as(
        "INSERT INTO candidates \
         (id, full_name, phone, email, source, email_verification_token, \
          email_verification_expires, created_at, updated_at) \
         VALUES ($1,$2,$3,$4,$5::text::\"CandidateSource\",$6,$7,$8,$8) \
         ON CONFLICT (email) DO UPDATE SET \
           email_verification_token = EXCLUDED.email_verification_token, \
           email_verification_expires = EXCLUDED.email_verification_expires \
         RETURNING id",
    )
    .bind(&id)
    .bind(
        dto.full_name
            .clone()
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "Ứng viên".to_string()),
    )
    .bind("")
    .bind(&email)
    .bind(CANDIDATE_SOURCE_DIRECT)
    .bind(&token)
    .bind(expires)
    .bind(now)
    .fetch_one(&state.db)
    .await?;

    // Mailer: port ở module mailer (R3) — hiện log để không chặn flow.
    println!(
        "[MAIL-STUB] candidate verify link: {}/verify-email?token={}",
        state.config.frontend_url, token
    );
    Ok(ok(
        &uri.to_string(),
        json!({ "success": true, "message": "Link xác thực đã được gửi tới email của bạn." }),
    ))
}

async fn verify_email(
    State(state): State<AppState>,
    OriginalUri(uri): OriginalUri,
    Query(q): Query<std::collections::HashMap<String, String>>,
) -> Result<Json<Value>, AppError> {
    let token = q.get("token").cloned().unwrap_or_default();
    let row: Option<(String, Option<NaiveDateTime>)> = sqlx::query_as(
        "SELECT id, email_verification_expires FROM candidates WHERE email_verification_token = $1",
    )
    .bind(&token)
    .fetch_optional(&state.db)
    .await?;
    let Some((id, expires)) = row else {
        return Err(AppError::bad_request(
            "Mã xác thực không hợp lệ hoặc đã qua sử dụng.",
        ));
    };
    if let Some(exp) = expires {
        if exp < Utc::now().naive_utc() {
            return Err(AppError::bad_request("Liên kết xác thực đã hết hạn."));
        }
    }
    sqlx::query(
        "UPDATE candidates SET is_email_verified = true, email_verification_token = NULL, \
         email_verification_expires = NULL, updated_at = $1 WHERE id = $2",
    )
    .bind(Utc::now().naive_utc())
    .bind(&id)
    .execute(&state.db)
    .await?;
    Ok(ok(
        &uri.to_string(),
        json!({ "success": true, "message": "Xác thực email thành công!" }),
    ))
}

async fn check_status(
    State(state): State<AppState>,
    OriginalUri(uri): OriginalUri,
    Query(q): Query<std::collections::HashMap<String, String>>,
) -> Result<Json<Value>, AppError> {
    let email = q.get("email").cloned().unwrap_or_default();
    let row: Option<(bool,)> =
        sqlx::query_as("SELECT is_email_verified FROM candidates WHERE email = $1")
            .bind(&email)
            .fetch_optional(&state.db)
            .await?;
    Ok(ok(
        &uri.to_string(),
        json!({ "isVerified": row.map(|r| r.0).unwrap_or(false) }),
    ))
}

async fn applications_by_email(
    State(state): State<AppState>,
    OriginalUri(uri): OriginalUri,
    Query(q): Query<std::collections::HashMap<String, String>>,
) -> Result<Json<Value>, AppError> {
    let email = q.get("email").cloned().unwrap_or_default();
    let cand: Option<(String,)> = sqlx::query_as("SELECT id FROM candidates WHERE email = $1")
        .bind(&email)
        .fetch_optional(&state.db)
        .await?;
    let Some((candidate_id,)) = cand else {
        return Ok(ok(&uri.to_string(), json!([])));
    };

    let apps: Vec<(String, String, String, NaiveDateTime)> = sqlx::query_as(
        "SELECT id, candidate_id, job_id, applied_at FROM applications \
         WHERE candidate_id = $1 ORDER BY applied_at DESC",
    )
    .bind(&candidate_id)
    .fetch_all(&state.db)
    .await?;

    let job_ids: Vec<String> = apps.iter().map(|a| a.2.clone()).collect();
    let mut jobs_map: std::collections::HashMap<String, Value> = std::collections::HashMap::new();
    if !job_ids.is_empty() {
        let jobs: Vec<(String, String, String, String)> = sqlx::query_as(
            "SELECT id, title, department, status::text AS status FROM job_postings WHERE id = ANY($1)",
        )
        .bind(&job_ids)
        .fetch_all(&state.db)
        .await?;
        for (id, title, department, status) in jobs {
            jobs_map.insert(
                id.clone(),
                json!({ "id": id, "title": title, "department": department, "status": status }),
            );
        }
    }

    let cands: Vec<CandidateRow> = sqlx::query_as(
        "SELECT c.id, c.full_name, c.phone, c.email, c.cv_url, c.cv_binary, c.google_id, \
         c.avatar_url, c.skills, c.expected_salary::float8 AS expected_salary, \
         c.source::text AS source, c.is_blacklisted, c.blacklist_reason, c.deleted_at, \
         c.created_at, c.updated_at, c.is_email_verified, c.email_verification_token, \
         c.email_verification_expires \
         FROM candidates c WHERE c.id = $1",
    )
    .bind(&candidate_id)
    .fetch_all(&state.db)
    .await?;
    let cand_map: std::collections::HashMap<String, Value> = cands
        .iter()
        .map(|c| {
            (
                c.id.clone(),
                json!({
                    "id": c.id,
                    "fullName": c.full_name,
                    "email": c.email,
                    "phone": c.phone,
                    "cvUrl": c.cv_url,
                    "skills": c.skills.0,
                }),
            )
        })
        .collect();

    let ints: Vec<(String, String, NaiveDateTime, String)> = sqlx::query_as(
        "SELECT i.id, i.application_id, i.scheduled_at, i.status::text AS status \
         FROM interviews i WHERE i.application_id = ANY($1) ORDER BY i.scheduled_at",
    )
    .bind(apps.iter().map(|a| a.0.clone()).collect::<Vec<_>>())
    .fetch_all(&state.db)
    .await?;
    let mut int_map: std::collections::HashMap<String, Vec<Value>> =
        std::collections::HashMap::new();
    for (id, app_id, scheduled_at, status) in ints {
        int_map.entry(app_id).or_default().push(json!({
            "id": id,
            "scheduledAt": iso(&scheduled_at),
            "status": status,
        }));
    }

    let data: Vec<Value> = apps
        .iter()
        .map(|(id, _cid, job_id, applied_at)| {
            json!({
                "id": id,
                "candidateId": candidate_id,
                "jobId": job_id,
                "appliedAt": iso(applied_at),
                "job": jobs_map.get(job_id),
                "candidate": cand_map.get(&candidate_id),
                "interviews": int_map.get(id).map(|v| json!(v)),
            })
        })
        .collect();
    Ok(ok(&uri.to_string(), data))
}

// ---------------------------------------------------------------------
// Protected endpoints (HR/ADMIN)
// ---------------------------------------------------------------------

#[derive(Deserialize)]
struct CreateCandidateDto {
    #[serde(rename = "fullName")]
    full_name: String,
    email: String,
    phone: Option<String>,
    source: Option<String>,
}

async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<CreateCandidateDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let full_name = dto.full_name.trim().to_string();
    let email = dto.email.trim().to_lowercase();
    if full_name.is_empty() || email.is_empty() || !email.contains('@') {
        return Err(AppError::bad_request("Full name và email không hợp lệ"));
    }
    let source = dto
        .source
        .unwrap_or_else(|| CANDIDATE_SOURCE_DIRECT.to_string());
    if ![
        CANDIDATE_SOURCE_FACEBOOK,
        CANDIDATE_SOURCE_LINKEDIN,
        CANDIDATE_SOURCE_DIRECT,
        CANDIDATE_SOURCE_OTHER,
    ]
    .contains(&source.as_str())
    {
        return Err(AppError::bad_request(format!(
            "Source must be one of: {CANDIDATE_SOURCE_FACEBOOK}, {CANDIDATE_SOURCE_LINKEDIN}, {CANDIDATE_SOURCE_DIRECT}, {CANDIDATE_SOURCE_OTHER}"
        )));
    }
    let id = uuid::Uuid::new_v4().to_string();
    let now = Utc::now().naive_utc();
    let row: CandidateRow = sqlx::query_as(
        "INSERT INTO candidates \
         (id, full_name, phone, email, source, created_at, updated_at) \
         VALUES ($1,$2,$3,$4,$5::text::\"CandidateSource\",$6,$6) \
         RETURNING id, full_name, phone, email, cv_url, cv_binary, google_id, avatar_url, \
         skills, expected_salary::float8 AS expected_salary, source::text AS source, \
         is_blacklisted, blacklist_reason, deleted_at, created_at, updated_at, \
         is_email_verified, email_verification_token, email_verification_expires",
    )
    .bind(&id)
    .bind(&full_name)
    .bind(dto.phone.unwrap_or_default())
    .bind(&email)
    .bind(&source)
    .bind(now)
    .fetch_one(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), candidate_json(&row)))
}

#[derive(Deserialize, Default)]
struct CandidatesQuery {
    blacklisted: Option<String>,
    page: Option<i64>,
    limit: Option<i64>,
}

async fn find_all(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Query(q): Query<CandidatesQuery>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let is_blacklisted = match q.blacklisted.as_deref() {
        Some("true") => Some(true),
        Some("false") => Some(false),
        _ => None,
    };
    let page = q.page.unwrap_or(1).max(1);
    let limit = q.limit.unwrap_or(50).clamp(1, 100);
    let offset = (page - 1) * limit;

    let rows: Vec<CandidateRow> = sqlx::query_as(
        "SELECT c.id, c.full_name, c.phone, c.email, c.cv_url, c.cv_binary, c.google_id, \
         c.avatar_url, c.skills, c.expected_salary::float8 AS expected_salary, \
         c.source::text AS source, c.is_blacklisted, c.blacklist_reason, c.deleted_at, \
         c.created_at, c.updated_at, c.is_email_verified, c.email_verification_token, \
         c.email_verification_expires \
         FROM candidates c \
         WHERE ($1::boolean IS NULL OR c.is_blacklisted = $1) \
         ORDER BY c.created_at DESC LIMIT $2 OFFSET $3",
    )
    .bind(is_blacklisted)
    .bind(limit)
    .bind(offset)
    .fetch_all(&state.db)
    .await?;
    let total: (i64,) = sqlx::query_as(
        "SELECT count(*) FROM candidates c \
         WHERE ($1::boolean IS NULL OR c.is_blacklisted = $1)",
    )
    .bind(is_blacklisted)
    .fetch_one(&state.db)
    .await?;
    let data: Vec<Value> = rows.iter().map(candidate_json).collect();
    Ok(ok(
        &uri.to_string(),
        json!({ "data": data, "total": total.0, "page": page, "limit": limit }),
    ))
}

/// Export CSV RAW (không envelope) — port candidates.controller.ts exportCsv.
async fn export_csv(State(state): State<AppState>, user: AuthUser) -> Result<Response, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let rows: Vec<(
        String,
        String,
        String,
        Option<String>,
        String,
        bool,
        NaiveDateTime,
    )> = sqlx::query_as(
        "SELECT id, full_name, email, phone, source::text AS source, is_blacklisted, \
             created_at FROM candidates ORDER BY created_at DESC",
    )
    .fetch_all(&state.db)
    .await?;

    fn csv_cell(v: &str) -> String {
        format!("\"{}\"", v.replace('"', "\"\""))
    }
    let mut lines: Vec<String> = vec![];
    lines.push(
        [
            "ID",
            "Full Name",
            "Email",
            "Phone",
            "Source",
            "Blacklisted",
            "Created At",
        ]
        .iter()
        .map(|h| csv_cell(h))
        .collect::<Vec<_>>()
        .join(","),
    );
    for (id, full_name, email, phone, source, is_blacklisted, created_at) in &rows {
        lines.push(
            [
                csv_cell(id),
                csv_cell(full_name),
                csv_cell(email),
                csv_cell(&phone.clone().unwrap_or_default()),
                csv_cell(source),
                csv_cell(if *is_blacklisted { "YES" } else { "NO" }),
                csv_cell(&iso(created_at)),
            ]
            .join(","),
        );
    }
    let csv = lines.join("\n");
    let mut res = Response::new(csv.into());
    res.headers_mut()
        .insert(header::CONTENT_TYPE, HeaderValue::from_static("text/csv"));
    res.headers_mut().insert(
        header::CONTENT_DISPOSITION,
        HeaderValue::from_static("attachment; filename=\"candidates.csv\""),
    );
    Ok(res)
}

async fn blacklist(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Path(id): Path<String>,
    body: Bytes,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let reason = extract_field(body, "reason").await?;
    let row: Option<CandidateRow> = sqlx::query_as(
        "UPDATE candidates SET is_blacklisted = true, blacklist_reason = $1, updated_at = $2 \
         WHERE id = $3 \
         RETURNING id, full_name, phone, email, cv_url, cv_binary, google_id, avatar_url, \
         skills, expected_salary::float8 AS expected_salary, source::text AS source, \
         is_blacklisted, blacklist_reason, deleted_at, created_at, updated_at, \
         is_email_verified, email_verification_token, email_verification_expires",
    )
    .bind(&reason)
    .bind(Utc::now().naive_utc())
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    match row {
        Some(row) => Ok(ok(&uri.to_string(), candidate_json(&row))),
        None => Err(AppError::not_found("Ung vien khong ton tai")),
    }
}

async fn unblacklist(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Path(id): Path<String>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let row: Option<CandidateRow> = sqlx::query_as(
        "UPDATE candidates SET is_blacklisted = false, blacklist_reason = NULL, updated_at = $1 \
         WHERE id = $2 \
         RETURNING id, full_name, phone, email, cv_url, cv_binary, google_id, avatar_url, \
         skills, expected_salary::float8 AS expected_salary, source::text AS source, \
         is_blacklisted, blacklist_reason, deleted_at, created_at, updated_at, \
         is_email_verified, email_verification_token, email_verification_expires",
    )
    .bind(Utc::now().naive_utc())
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    match row {
        Some(row) => Ok(ok(&uri.to_string(), candidate_json(&row))),
        None => Err(AppError::not_found("Ung vien khong ton tai")),
    }
}

// ---------------------------------------------------------------------
// RAW: view-cv / download-cv
// ---------------------------------------------------------------------

/// Tải file từ URL public (proxy streamCv) → bytes + content-type.
async fn stream_cv_from_url(url: &str) -> Result<(Vec<u8>, String), AppError> {
    let client = reqwest::Client::new();
    let resp = client
        .get(url)
        .send()
        .await
        .and_then(|r| r.error_for_status())
        .map_err(|e| AppError::internal(format!("Lỗi khi tải CV: {e}")))?;
    let content_type = resp
        .headers()
        .get(header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .map(|s| s.to_string())
        .unwrap_or_else(|| "application/pdf".to_string());
    let bytes = resp
        .bytes()
        .await
        .map_err(|e| AppError::internal(format!("Lỗi khi tải CV: {e}")))?
        .to_vec();
    Ok((bytes, content_type))
}

async fn view_cv(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<Response, AppError> {
    require_role(&user, &["ADMIN", "HR", "INTERVIEWER"])?;
    let Some(candidate) = find_one(&state, &id).await? else {
        return Ok(text_response(
            StatusCode::NOT_FOUND,
            "Không tìm thấy ứng viên trong hệ thống".to_string(),
        ));
    };

    let is_db_cv = candidate
        .cv_url
        .as_deref()
        .map(|u| u.starts_with("database://"))
        .unwrap_or(false)
        || candidate.cv_binary.is_some();
    if is_db_cv {
        let Some(bytes) = candidate.cv_binary.clone() else {
            return Ok(text_response(
                StatusCode::NOT_FOUND,
                "Dữ liệu CV trong Database bị trống".to_string(),
            ));
        };
        let mut res = Response::new(bytes.into());
        res.headers_mut().insert(
            header::CONTENT_TYPE,
            HeaderValue::from_static("application/pdf"),
        );
        return Ok(res);
    }
    let Some(cv_url) = candidate.cv_url.clone() else {
        return Ok(text_response(
            StatusCode::NOT_FOUND,
            "Không tìm thấy link CV".to_string(),
        ));
    };
    if cv_url.starts_with("http") {
        return Ok(redirect_response(&cv_url));
    }
    match stream_cv_from_url(&cv_url).await {
        Ok((bytes, content_type)) => {
            let mut res = Response::new(bytes.into());
            res.headers_mut().insert(
                header::CONTENT_TYPE,
                HeaderValue::from_str(&content_type)
                    .unwrap_or_else(|_| HeaderValue::from_static("application/pdf")),
            );
            Ok(res)
        }
        Err(e) => Ok(text_response(
            StatusCode::INTERNAL_SERVER_ERROR,
            e.message.clone(),
        )),
    }
}

/// JS `encodeURIComponent` (UTF-8 + unreserved [A-Za-z0-9-_.!~*'()]).
fn encode_uri_component(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z'
            | b'a'..=b'z'
            | b'0'..=b'9'
            | b'-'
            | b'_'
            | b'.'
            | b'!'
            | b'~'
            | b'*'
            | b'\''
            | b'('
            | b')' => (b as char).to_string(),
            _ => format!("%{b:02X}"),
        })
        .collect()
}

async fn download_cv(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<Response, AppError> {
    require_role(&user, &["ADMIN", "HR", "INTERVIEWER"])?;
    let Some(candidate) = find_one(&state, &id).await? else {
        return Ok(text_response(
            StatusCode::NOT_FOUND,
            "Không tìm thấy ứng viên".to_string(),
        ));
    };

    let file_name = format!("CV_{}.pdf", candidate.full_name.replace(' ', "_"));
    let ascii_name: String = file_name.chars().filter(|c| c.is_ascii()).collect();
    let disposition = format!(
        "attachment; filename=\"{ascii_name}\"; filename*=UTF-8''{}",
        encode_uri_component(&file_name)
    );

    let mut builder = Response::builder().header(
        header::CONTENT_DISPOSITION,
        HeaderValue::from_str(&disposition)
            .unwrap_or_else(|_| HeaderValue::from_static("attachment")),
    );

    let is_db_cv = candidate
        .cv_url
        .as_deref()
        .map(|u| u.starts_with("database://"))
        .unwrap_or(false)
        || candidate.cv_binary.is_some();
    if is_db_cv {
        let Some(bytes) = candidate.cv_binary.clone() else {
            return Ok(text_response(
                StatusCode::NOT_FOUND,
                "Dữ liệu CV trong Database bị trống".to_string(),
            ));
        };
        builder = builder.header(header::CONTENT_TYPE, "application/pdf");
        return Ok(builder.body(bytes.into()).unwrap());
    }
    let Some(cv_url) = candidate.cv_url.clone() else {
        return Ok(text_response(
            StatusCode::NOT_FOUND,
            "Không tìm thấy link CV".to_string(),
        ));
    };
    if cv_url.starts_with("http") {
        // TS streamCv cho URL http — redirect cho browsertải về đúng origin.
        return Ok(redirect_response(&cv_url));
    }
    match stream_cv_from_url(&cv_url).await {
        Ok((bytes, content_type)) => {
            let res = builder
                .header(
                    header::CONTENT_TYPE,
                    HeaderValue::from_str(&content_type)
                        .unwrap_or_else(|_| HeaderValue::from_static("application/pdf")),
                )
                .body(bytes.into())
                .unwrap();
            Ok(res)
        }
        Err(e) => Ok(text_response(
            StatusCode::INTERNAL_SERVER_ERROR,
            e.message.clone(),
        )),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn text_response_preserves_status_code() {
        let res = text_response(StatusCode::NOT_FOUND, "missing".to_string());
        assert_eq!(res.status(), StatusCode::NOT_FOUND);
    }
}
