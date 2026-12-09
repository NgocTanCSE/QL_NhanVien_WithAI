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

//! Applications module — port 10 endpoint từ `apps/backend/src/modules/applications/*` (R2-A1).
//! Path/envelope/roles giữ nguyên contract (docs/rust/api-contract.md).
//!
//! Upload CV: axum Multipart; chỉ `application/pdf` + magic bytes `%PDF-`; ghi temp
//! (std::env::temp_dir) rồi xoá best-effort. Storage: SUPABASE_URL/KEY thiếu →
//! lưu DB `cv_binary` + `cv_url = "database://..."`.

use std::time::{SystemTime, UNIX_EPOCH};

use axum::body::Bytes;
use axum::extract::{Multipart, OriginalUri, Path, Query, State};
use axum::routing::{get, post, put};
use axum::{Json, Router};
use chrono::{NaiveDateTime, Utc};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::db::models::enums::{
    APPLICATION_STATUS_HIRED, APPLICATION_STATUS_INTERVIEW, APPLICATION_STATUS_NEW,
    APPLICATION_STATUS_OFFER, APPLICATION_STATUS_REJECTED, APPLICATION_STATUS_REVIEWING,
    APPLICATION_STATUS_SCREENING, OFFER_STATUS_ACCEPTED, OFFER_STATUS_PENDING,
    OFFER_STATUS_REJECTED,
};
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/applications/public/apply", post(apply_public))
        .route("/applications/apply-with-profile", post(apply_with_profile))
        .route("/applications/my", get(find_my))
        .route("/applications", get(find_all))
        .route("/applications/{id}", get(find_one))
        .route("/applications/{id}", put(update))
        .route("/applications/{id}/status", put(update_status))
        .route("/applications/{id}/talent-pool", put(toggle_talent_pool))
        .route("/applications/{id}/analyze", post(analyze))
        .route("/applications/{id}/offer-status", put(update_offer_status))
}

/// Format timestamp kiểu JS `Date.toISOString()` (UTC): 2026-12-03T10:00:00.000Z.
fn iso(dt: &NaiveDateTime) -> String {
    dt.format("%Y-%m-%dT%H:%M:%S%.3fZ").to_string()
}

const APPLICATION_STATUSES: [&str; 7] = [
    APPLICATION_STATUS_NEW,
    APPLICATION_STATUS_SCREENING,
    APPLICATION_STATUS_REVIEWING,
    APPLICATION_STATUS_INTERVIEW,
    APPLICATION_STATUS_OFFER,
    APPLICATION_STATUS_HIRED,
    APPLICATION_STATUS_REJECTED,
];

#[derive(sqlx::FromRow)]
struct CandidateLite {
    id: String,
    full_name: String,
    phone: Option<String>,
    email: String,
    cv_url: Option<String>,
    google_id: Option<String>,
    avatar_url: Option<String>,
    skills: sqlx::types::Json<serde_json::Value>,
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

#[derive(sqlx::FromRow)]
struct ApplicationRow {
    id: String,
    candidate_id: String,
    job_id: String,
    status: String,
    ai_matching_score: Option<f64>,
    ai_analysis: Option<sqlx::types::Json<Value>>,
    evaluation_score: Option<f64>,
    is_talent_pool: bool,
    notes: Option<String>,
    deleted_at: Option<NaiveDateTime>,
    applied_at: NaiveDateTime,
    last_action_at: NaiveDateTime,
    updated_at: NaiveDateTime,
}

fn application_json(a: &ApplicationRow) -> Value {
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
        "deletedAt": a.deleted_at.map(|d| iso(&d)),
        "appliedAt": iso(&a.applied_at),
        "lastActionAt": iso(&a.last_action_at),
        "updatedAt": iso(&a.updated_at),
    })
}

async fn find_application(state: &AppState, id: &str) -> Result<Option<ApplicationRow>, AppError> {
    let row: Option<ApplicationRow> = sqlx::query_as(
        "SELECT a.id, a.candidate_id, a.job_id, a.status::text AS status, a.ai_matching_score, \
         a.ai_analysis, a.evaluation_score, a.is_talent_pool, a.notes, a.deleted_at, \
         a.applied_at, a.last_action_at, a.updated_at \
         FROM applications a WHERE a.id = $1",
    )
    .bind(id)
    .fetch_optional(&state.db)
    .await?;
    Ok(row)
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

async fn extract_bool_field(body: Bytes, key: &str) -> Result<bool, AppError> {
    let text = String::from_utf8_lossy(&body).trim().to_string();
    if let Ok(v) = serde_json::from_str::<Value>(&text) {
        return v
            .get(key)
            .and_then(|x| x.as_bool())
            .ok_or_else(|| AppError::bad_request(format!("Thiếu field '{key}'")));
    }
    match text.as_str() {
        "true" | "TRUE" | "1" => Ok(true),
        "false" | "FALSE" | "0" => Ok(false),
        _ => Err(AppError::bad_request(format!(
            "Field '{key}' phải là boolean"
        ))),
    }
}

/// Audit log best-effort (port audit.service.ts — không làm fail request).
async fn audit(
    state: &AppState,
    user_id: Option<&str>,
    action: &str,
    entity: &str,
    entity_id: &str,
    details: Value,
) {
    let _ = sqlx::query(
        "INSERT INTO audit_logs (id, user_id, action, entity, entity_id, details, created_at) \
         VALUES ($1,$2,$3,$4,$5,$6,$7)",
    )
    .bind(uuid::Uuid::new_v4().to_string())
    .bind(user_id)
    .bind(action)
    .bind(entity)
    .bind(entity_id)
    .bind(sqlx::types::Json(details))
    .bind(Utc::now().naive_utc())
    .execute(&state.db)
    .await;
}

fn valid_status(status: &str) -> bool {
    APPLICATION_STATUSES.contains(&status)
}

// ---------------------------------------------------------------------
// Storage (port storage.service.ts — Supabase REST; fallback database://)
// ---------------------------------------------------------------------

struct SupabaseConfig {
    url: String,
    key: String,
    bucket: String,
}

fn supabase_config() -> Option<SupabaseConfig> {
    let url = std::env::var("SUPABASE_URL").ok()?.trim().to_string();
    if url.is_empty() {
        return None;
    }
    let key = std::env::var("SUPABASE_SERVICE_ROLE_KEY")
        .ok()
        .filter(|v| !v.is_empty())
        .or_else(|| {
            std::env::var("SUPABASE_ANON_KEY")
                .ok()
                .filter(|v| !v.is_empty())
        })?;
    if key.is_empty() {
        return None;
    }
    let url = if !url.starts_with("http") {
        if url.contains('.') {
            format!("https://{url}")
        } else {
            format!("https://{url}.supabase.co")
        }
    } else {
        url
    };
    let bucket = std::env::var("SUPABASE_BUCKET")
        .ok()
        .filter(|v| !v.is_empty())
        .unwrap_or_else(|| "CVS".to_string());
    Some(SupabaseConfig {
        url: url.trim_end_matches('/').to_string(),
        key,
        bucket,
    })
}

/// Chuẩn hóa tên file (port sanitizeFilename — ước lượng NFD: dĐ→dD, ASCII
/// alphanumeric giữ nguyên, ký tự còn lại → '_', gộp '__' → '_').
fn sanitize_filename(filename: &str) -> String {
    let (base, ext) = match std::path::Path::new(filename)
        .extension()
        .and_then(|e| e.to_str())
    {
        Some(e) => {
            let b = filename.strip_suffix(&format!(".{e}")).unwrap_or(filename);
            (b, format!(".{e}"))
        }
        None => (filename, ".pdf".to_string()),
    };
    let mapped: String = base
        .chars()
        .map(|c| match c {
            'đ' => 'd',
            'Đ' => 'D',
            c if c.is_ascii_alphanumeric() => c,
            _ => '_',
        })
        .collect();
    let mut collapsed = String::with_capacity(mapped.len());
    let mut last_underscore = false;
    for ch in mapped.chars() {
        if ch == '_' {
            if last_underscore {
                continue;
            }
            last_underscore = true;
        } else {
            last_underscore = false;
        }
        collapsed.push(ch);
    }
    format!("{collapsed}{ext}")
}

fn millis_now() -> u128 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0)
}

/// Upload CV lên Supabase Storage qua REST API.
/// Trả Err khi không có cấu hình hoặc upload fail (caller quyết định fallback).
async fn upload_cv_to_supabase(
    cfg: &SupabaseConfig,
    bytes: &[u8],
    original_name: &str,
) -> Result<String, AppError> {
    let uuid4 = uuid::Uuid::new_v4().to_string();
    let filename = format!(
        "cv_{}_{}_{}",
        millis_now(),
        uuid4.get(..4).unwrap_or("0000"),
        sanitize_filename(original_name)
    );
    let path = format!("{}/storage/v1/object/{}/{}", cfg.url, cfg.bucket, filename);
    let client = reqwest::Client::new();
    let resp = client
        .post(&path)
        .header("Authorization", format!("Bearer {}", cfg.key))
        .header("Content-Type", "application/pdf")
        .header("x-upsert", "false")
        .body(bytes.to_vec())
        .send()
        .await
        .map_err(|e| AppError::internal(format!("Upload CV lỗi: {e}")))?;
    let resp = resp
        .error_for_status()
        .map_err(|e| AppError::internal(format!("Upload CV lỗi: {e}")))?;
    let _resp_json: Value = resp.json().await.unwrap_or(Value::Null);
    let public_url = format!("{}/storage/v1/object/public/{}", cfg.url, cfg.bucket);
    Ok(format!("{public_url}/{filename}"))
}

/// Base64 STANDARD (RFC 4648) — dùng cho Gemini inlineData. Viết tay vì crate
/// `base64` chưa có trong Cargo.toml.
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

// ---------------------------------------------------------------------
// Shared: job/candidate lookup cho apply/analyze/offer-status
// ---------------------------------------------------------------------

async fn find_job(
    state: &AppState,
    job_id: &str,
) -> Result<Option<(String, String, String)>, AppError> {
    // (id, title, status::text)
    let row: Option<(String, String, String)> =
        sqlx::query_as("SELECT id, title, status::text AS status FROM job_postings WHERE id = $1")
            .bind(job_id)
            .fetch_optional(&state.db)
            .await?;
    Ok(row)
}

/// Kiểm tra job tồn tại + OPEN (cụ thể hóa 2 exception của TS).
async fn check_job_open(state: &AppState, job_id: &str) -> Result<(String, String), AppError> {
    let Some((id, title, status)) = find_job(state, job_id).await? else {
        return Err(AppError::not_found("Tin tuyển dụng không tồnại"));
    };
    if status == "CLOSED" {
        return Err(AppError::bad_request(
            "Vị trí này đã tuyển đủ hoặc đã dừng nhận hồ sơ.",
        ));
    }
    Ok((id, title))
}

async fn create_application(
    state: &AppState,
    candidate_id: &str,
    job_id: &str,
) -> Result<String, AppError> {
    let id = uuid::Uuid::new_v4().to_string();
    let now = Utc::now().naive_utc();
    let created: (String,) = sqlx::query_as(
        "INSERT INTO applications \
         (id, candidate_id, job_id, status, applied_at, last_action_at, updated_at) \
         VALUES ($1,$2,$3,$4::text::\"ApplicationStatus\",$5,$5,$5) RETURNING id",
    )
    .bind(&id)
    .bind(candidate_id)
    .bind(job_id)
    .bind(APPLICATION_STATUS_NEW)
    .bind(now)
    .fetch_one(&state.db)
    .await?;
    Ok(created.0)
}

/// Cập nh� last_action_at cho đơn đã tồn tại (trùng đơn).
async fn touch_application(state: &AppState, id: &str) -> Result<(), AppError> {
    sqlx::query("UPDATE applications SET last_action_at = $1, updated_at = $1 WHERE id = $2")
        .bind(Utc::now().naive_utc())
        .bind(id)
        .execute(&state.db)
        .await?;
    Ok(())
}

// ---------------------------------------------------------------------
// POST /applications/public/apply (multipart)
// ---------------------------------------------------------------------

async fn apply_public(
    State(state): State<AppState>,
    OriginalUri(uri): OriginalUri,
    mut multipart: Multipart,
) -> Result<Json<Value>, AppError> {
    let mut full_name = String::new();
    let mut email = String::new();
    let mut phone = String::new();
    let mut job_id = String::new();
    let mut source = String::new();
    let mut cv_file: Option<(String, Vec<u8>)> = None; // (original_name, bytes)

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| AppError::bad_request(e.to_string()))?
    {
        let name = field.name().unwrap_or_default().to_string();
        let file_name = field.file_name().unwrap_or_default().to_string();
        let content_type = field.content_type().unwrap_or_default().to_string();
        let bytes = field
            .bytes()
            .await
            .map_err(|e| AppError::bad_request(e.to_string()))?;
        if name == "cv" {
            if content_type != "application/pdf" {
                return Err(AppError::bad_request("Chỉ chấp nhận file PDF"));
            }
            if bytes.len() > 5 * 1024 * 1024 {
                return Err(AppError::bad_request("File quá lớn (tối đa 5MB)"));
            }
            // Kiểm tra magic bytes: 5 byte đầu phải là "%PDF-"
            if bytes.len() < 5 || &bytes[..5] != b"%PDF-" {
                return Err(AppError::bad_request("File không phải PDF hợp lệ"));
            }
            cv_file = Some((file_name, bytes.to_vec()));
        } else {
            let text = String::from_utf8_lossy(&bytes).to_string();
            match name.as_str() {
                "fullName" => full_name = text,
                "email" => email = text,
                "phone" => phone = text,
                "jobId" => job_id = text,
                "source" => source = text,
                _ => {}
            }
        }
    }

    // ValidationPipe cơ bản (ApplyPublicDto).
    if full_name.trim().is_empty() || email.trim().is_empty() || !email.contains('@') {
        return Err(AppError::bad_request("Thông tin ứng viên không hợp lệ"));
    }
    if job_id.trim().is_empty() {
        return Err(AppError::bad_request("Mã công việc (jobId) không hợp lệ"));
    }
    let (job_id, job_title) = check_job_open(&state, job_id.trim()).await?;

    // Upload CV: ghi temp (os.tmpdir) → storage → xoá temp best-effort.
    let mut cv_url: Option<String> = None;
    let mut cv_binary: Option<Vec<u8>> = None;
    if let Some((original_name, bytes)) = &cv_file {
        let temp_path =
            std::env::temp_dir().join(format!("cv-{}-{}.pdf", millis_now(), uuid::Uuid::new_v4()));
        if let Err(e) = std::fs::write(&temp_path, bytes) {
            return Err(AppError::internal(format!("Không ghi được file tạm: {e}")));
        }
        let upload_result = match supabase_config() {
            Some(cfg) => upload_cv_to_supabase(&cfg, bytes, original_name).await,
            None => Err(AppError::internal("Supabase chưa cấu hình")),
        };
        let url = match upload_result {
            Ok(u) => u,
            Err(e) => {
                println!(
                    "[STORAGE] Upload CV thất bại, fallback database://: {}",
                    e.message
                );
                format!("database://{}", sanitize_filename(original_name))
            }
        };
        // TS: cvBinary chỉ đọc khi cvUrl bắt đầu bằng database://
        if url.starts_with("database://") {
            cv_binary = Some(bytes.clone());
        }
        cv_url = Some(url);
        let _ = std::fs::remove_file(&temp_path); // best-effort unlink
    }

    // 1. Tìm ứng viên theo email.
    let candidate: Option<(String, String, String, bool, Option<String>, bool)> = sqlx::query_as(
        "SELECT id, full_name, phone, email, google_id, is_email_verified \
         FROM candidates WHERE email = $1",
    )
    .bind(&email)
    .fetch_optional(&state.db)
    .await?;

    // Email chưa xác thực (không Google) → gửi lại link, chặn nộp đơn.
    if let Some((cand_id, _cand_name, _, _, google_id, is_verified)) = &candidate {
        if google_id.is_none() && !*is_verified {
            let token = uuid::Uuid::new_v4().to_string();
            let expires = Utc::now().naive_utc() + chrono::TimeDelta::minutes(30);
            let _ = sqlx::query(
                "UPDATE candidates SET email_verification_token = $1, \
                 email_verification_expires = $2, updated_at = $3 WHERE id = $4",
            )
            .bind(&token)
            .bind(expires)
            .bind(Utc::now().naive_utc())
            .bind(cand_id)
            .execute(&state.db)
            .await;
            println!(
                "[MAIL-STUB] candidate verify link: {}/verify-email?token={}",
                state.config.frontend_url, token
            );
            return Err(AppError::bad_request(
                "Email đã tồn tại chưa xác thực. Chúng tôi đã gửi lại email xác thực — vui lòng xác nhận rồi nộp đơn lần nữa.",
            ));
        }
    }

    // 2. Upsert candidate.
    let candidate_id = if let Some((cand_id, _, _, _, _, _)) = &candidate {
        let now = Utc::now().naive_utc();
        let row: (String,) = sqlx::query_as(
            "UPDATE candidates SET full_name = $1, phone = $2, \
             cv_url = COALESCE($3, cv_url), cv_binary = COALESCE($4, cv_binary), \
             updated_at = $5 WHERE id = $6 RETURNING id",
        )
        .bind(full_name.trim())
        .bind(phone.trim())
        .bind(&cv_url)
        .bind(&cv_binary)
        .bind(now)
        .bind(cand_id)
        .fetch_one(&state.db)
        .await?;
        row.0
    } else {
        let id = uuid::Uuid::new_v4().to_string();
        let now = Utc::now().naive_utc();
        let source_val = if source.trim().is_empty() {
            "DIRECT".to_string()
        } else {
            source.trim().to_string()
        };
        let row: (String,) = sqlx::query_as(
            "INSERT INTO candidates \
             (id, full_name, phone, email, cv_url, cv_binary, source, created_at, updated_at) \
             VALUES ($1,$2,$3,$4,$5,$6,$7::text::\"CandidateSource\",$8,$8) RETURNING id",
        )
        .bind(&id)
        .bind(full_name.trim())
        .bind(phone.trim())
        .bind(&email)
        .bind(&cv_url)
        .bind(&cv_binary)
        .bind(&source_val)
        .bind(now)
        .fetch_one(&state.db)
        .await?;
        row.0
    };

    // 3. Kiểm tra trùng đơn (candidate_id, job_id).
    let existing: Option<(String,)> =
        sqlx::query_as("SELECT id FROM applications WHERE candidate_id = $1 AND job_id = $2")
            .bind(&candidate_id)
            .bind(&job_id)
            .fetch_optional(&state.db)
            .await?;
    if let Some((existing_id,)) = existing {
        touch_application(&state, &existing_id).await?;
        return Ok(ok(
            &uri.to_string(),
            json!({
                "success": true,
                "message": "Thông tin hồ sơ ứng tuyển của bạn đã được cập nhật thành công!",
                "applicationId": existing_id,
                "hasCv": cv_url.is_some(),
                "isUpdate": true,
            }),
        ));
    }

    // 4. Tạo application.
    let application_id = create_application(&state, &candidate_id, &job_id).await?;
    audit(
        &state,
        None,
        "APPLICATION_APPLIED",
        "Application",
        &application_id,
        json!({ "candidateEmail": email, "jobTitle": job_title }),
    )
    .await;
    // Mailer/notification: stub (module mailer/notifications ở R3).
    println!("[MAIL-STUB] application received: {email} / {full_name} / {job_title}");
    println!("[NOTIFY-STUB] Hồ sơ ứng tuyển mới: {full_name} vừa ứng tuyển vị trí {job_title}");

    Ok(ok(
        &uri.to_string(),
        json!({
            "success": true,
            "message": "Đơn ứng tuyển đã được ghi nhận!",
            "applicationId": application_id,
            "hasCv": cv_url.is_some(),
        }),
    ))
}

// ---------------------------------------------------------------------
// POST /applications/apply-with-profile (JWT CANDIDATE)
// ---------------------------------------------------------------------

async fn apply_with_profile(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    body: Bytes,
) -> Result<Json<Value>, AppError> {
    let job_id = extract_field(body, "jobId").await?;
    let (_job_id, job_title) = check_job_open(&state, job_id.trim()).await?;

    let candidate: Option<(String,)> = sqlx::query_as("SELECT id FROM candidates WHERE id = $1")
        .bind(&user.id)
        .fetch_optional(&state.db)
        .await?;
    if candidate.is_none() {
        return Err(AppError::not_found("Thông tin ứng viên không tồnại"));
    }

    let existing: Option<(String,)> =
        sqlx::query_as("SELECT id FROM applications WHERE candidate_id = $1 AND job_id = $2")
            .bind(&user.id)
            .bind(&job_id)
            .fetch_optional(&state.db)
            .await?;
    if let Some((existing_id,)) = existing {
        touch_application(&state, &existing_id).await?;
        return Ok(ok(
            &uri.to_string(),
            json!({
                "success": true,
                "message": "Hồ sơ của bạn đã được cập nhật thành công bằng tài khoản Profile!",
                "applicationId": existing_id,
                "isUpdate": true,
            }),
        ));
    }

    let application_id = create_application(&state, &user.id, &job_id).await?;
    audit(
        &state,
        Some(&user.id),
        "APPLICATION_PROFILE_APPLIED",
        "Application",
        &application_id,
        json!({ "jobTitle": job_title }),
    )
    .await;
    println!(
        "[MAIL-STUB] application received (profile): {}/{}",
        user.email, job_title
    );

    Ok(ok(
        &uri.to_string(),
        json!({
            "success": true,
            "message": "Nộp đơn thành công bằng tài khoản Profile!",
            "applicationId": application_id,
        }),
    ))
}

// ---------------------------------------------------------------------
// GET /applications/my
// ---------------------------------------------------------------------

async fn find_my(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let apps: Vec<ApplicationRow> = sqlx::query_as(
        "SELECT a.id, a.candidate_id, a.job_id, a.status::text AS status, a.ai_matching_score, \
         a.ai_analysis, a.evaluation_score, a.is_talent_pool, a.notes, a.deleted_at, \
         a.applied_at, a.last_action_at, a.updated_at \
         FROM applications a WHERE a.candidate_id = $1 ORDER BY a.applied_at DESC",
    )
    .bind(&user.id)
    .fetch_all(&state.db)
    .await?;

    let job_ids: Vec<String> = apps.iter().map(|a| a.job_id.clone()).collect();
    let mut jobs_map = std::collections::HashMap::new();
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

    let int_rows: Vec<(String, String, NaiveDateTime, String)> = sqlx::query_as(
        "SELECT i.id, i.application_id, i.scheduled_at, i.status::text AS status \
         FROM interviews i WHERE i.application_id = ANY($1) ORDER BY i.scheduled_at",
    )
    .bind(apps.iter().map(|a| a.id.clone()).collect::<Vec<_>>())
    .fetch_all(&state.db)
    .await?;
    let mut int_map: std::collections::HashMap<String, Vec<Value>> =
        std::collections::HashMap::new();
    for (id, app_id, scheduled_at, status) in int_rows {
        int_map.entry(app_id).or_default().push(json!({
            "id": id,
            "status": status,
            "scheduledAt": iso(&scheduled_at),
        }));
    }

    let data: Vec<Value> = apps
        .iter()
        .map(|a| {
            let mut v = application_json(a);
            let obj = v.as_object_mut().unwrap();
            obj.insert(
                "job".into(),
                jobs_map.get(&a.job_id).cloned().unwrap_or(Value::Null),
            );
            obj.insert(
                "interviews".into(),
                int_map
                    .get(&a.id)
                    .cloned()
                    .map(|v| json!(v))
                    .unwrap_or(Value::Null),
            );
            v
        })
        .collect();
    Ok(ok(&uri.to_string(), data))
}

// ---------------------------------------------------------------------
// GET /applications (HR/ADMIN — filter jobId/status + pagination)
// ---------------------------------------------------------------------

#[derive(Deserialize, Default)]
#[serde(rename_all = "camelCase")]
struct ApplicationsQuery {
    job_id: Option<String>,
    status: Option<String>,
    page: Option<i64>,
    limit: Option<i64>,
}

async fn find_all(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Query(q): Query<ApplicationsQuery>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let page = q.page.unwrap_or(1).max(1);
    let limit = q.limit.unwrap_or(20).clamp(1, 100);
    let offset = (page - 1) * limit;

    let apps: Vec<ApplicationRow> = sqlx::query_as(
        "SELECT a.id, a.candidate_id, a.job_id, a.status::text AS status, a.ai_matching_score, \
         a.ai_analysis, a.evaluation_score, a.is_talent_pool, a.notes, a.deleted_at, \
         a.applied_at, a.last_action_at, a.updated_at \
         FROM applications a \
         WHERE ($1::text IS NULL OR a.job_id = $1) \
           AND ($2::text IS NULL OR a.status = $2::text::\"ApplicationStatus\") \
         ORDER BY a.ai_matching_score DESC NULLS LAST, a.applied_at DESC \
         LIMIT $3 OFFSET $4",
    )
    .bind(q.job_id)
    .bind(q.status)
    .bind(limit)
    .bind(offset)
    .fetch_all(&state.db)
    .await?;

    // Include: candidate {id,fullName,email,phone,cvUrl,skills,source},
    // job {id,title}, interviews {id,scheduledAt,status}.
    let cand_ids: Vec<String> = apps.iter().map(|a| a.candidate_id.clone()).collect();
    let job_ids: Vec<String> = apps.iter().map(|a| a.job_id.clone()).collect();
    let mut cand_map = std::collections::HashMap::new();
    if !cand_ids.is_empty() {
        let cands: Vec<(
            String,
            String,
            String,
            Option<String>,
            Option<String>,
            Value,
            String,
        )> = sqlx::query_as(
            "SELECT c.id, c.full_name, c.email, c.phone, c.cv_url, c.skills, \
                 c.source::text AS source FROM candidates c WHERE c.id = ANY($1)",
        )
        .bind(&cand_ids)
        .fetch_all(&state.db)
        .await?;
        for (id, full_name, email, phone, cv_url, skills, source) in cands {
            cand_map.insert(
                id.clone(),
                json!({
                    "id": id,
                    "fullName": full_name,
                    "email": email,
                    "phone": phone,
                    "cvUrl": cv_url,
                    "skills": skills,
                    "source": source,
                }),
            );
        }
    }
    let mut jobs_map = std::collections::HashMap::new();
    if !job_ids.is_empty() {
        let jobs: Vec<(String, String)> =
            sqlx::query_as("SELECT id, title FROM job_postings WHERE id = ANY($1)")
                .bind(&job_ids)
                .fetch_all(&state.db)
                .await?;
        for (id, title) in jobs {
            jobs_map.insert(id.clone(), json!({ "id": id, "title": title }));
        }
    }
    let int_rows: Vec<(String, String, NaiveDateTime, String)> = sqlx::query_as(
        "SELECT i.id, i.application_id, i.scheduled_at, i.status::text AS status \
         FROM interviews i WHERE i.application_id = ANY($1) ORDER BY i.scheduled_at",
    )
    .bind(apps.iter().map(|a| a.id.clone()).collect::<Vec<_>>())
    .fetch_all(&state.db)
    .await?;
    let mut int_map: std::collections::HashMap<String, Vec<Value>> =
        std::collections::HashMap::new();
    for (id, app_id, scheduled_at, status) in int_rows {
        int_map.entry(app_id).or_default().push(json!({
            "id": id,
            "scheduledAt": iso(&scheduled_at),
            "status": status,
        }));
    }

    let data: Vec<Value> = apps
        .iter()
        .map(|a| {
            let mut v = application_json(a);
            let obj = v.as_object_mut().unwrap();
            obj.insert(
                "candidate".into(),
                cand_map
                    .get(&a.candidate_id)
                    .cloned()
                    .unwrap_or(Value::Null),
            );
            obj.insert(
                "job".into(),
                jobs_map.get(&a.job_id).cloned().unwrap_or(Value::Null),
            );
            obj.insert(
                "interviews".into(),
                int_map
                    .get(&a.id)
                    .cloned()
                    .map(|v| json!(v))
                    .unwrap_or(Value::Null),
            );
            v
        })
        .collect();
    Ok(ok(&uri.to_string(), data))
}

// ---------------------------------------------------------------------
// GET /applications/{id} (HR/ADMIN/INTERVIEWER — include đầy đủ)
// ---------------------------------------------------------------------

async fn find_one(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Path(id): Path<String>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR", "INTERVIEWER"])?;
    let Some(app) = find_application(&state, &id).await? else {
        return Err(AppError::not_found("Đơn ứng tuyển không tồnại"));
    };

    // candidate {id,fullName,phone,email,cvUrl,googleId,avatarUrl,skills,expectedSalary,
    //   source,isBlacklisted,blacklistReason,isEmailVerified,createdAt,updatedAt}
    let cand: Option<(
        String,
        String,
        Option<String>,
        String,
        Option<String>,
        Option<String>,
        Option<String>,
        Value,
        Option<f64>,
        String,
        bool,
        Option<String>,
        bool,
        NaiveDateTime,
        NaiveDateTime,
    )> = sqlx::query_as(
        "SELECT c.id, c.full_name, c.phone, c.email, c.cv_url, c.google_id, c.avatar_url, \
         c.skills, c.expected_salary::float8 AS expected_salary, c.source::text AS source, \
         c.is_blacklisted, c.blacklist_reason, c.is_email_verified, c.created_at, c.updated_at \
         FROM candidates c WHERE c.id = $1",
    )
    .bind(&app.candidate_id)
    .fetch_optional(&state.db)
    .await?;
    let candidate = match cand {
        Some((
            cid,
            full_name,
            phone,
            email,
            cv_url,
            google_id,
            avatar_url,
            skills,
            expected_salary,
            source,
            is_blacklisted,
            blacklist_reason,
            is_email_verified,
            created_at,
            updated_at,
        )) => {
            let mut obj = json!({
                "id": cid,
                "fullName": full_name,
                "phone": phone,
                "email": email,
                "cvUrl": cv_url,
                "googleId": google_id,
                "avatarUrl": avatar_url,
                "skills": skills,
                "expectedSalary": expected_salary,
                "source": source,
                "isBlacklisted": is_blacklisted,
                "blacklistReason": blacklist_reason,
                "isEmailVerified": is_email_verified,
                "createdAt": iso(&created_at),
                "updatedAt": iso(&updated_at),
            });
            // Interviewer không được xem expectedSalary (applications.service.ts).
            if user.role == "INTERVIEWER" {
                obj.as_object_mut().unwrap().remove("expectedSalary");
            }
            obj
        }
        None => Value::Null,
    };

    // job: true (full scalar).
    let job: Option<Value> = sqlx::query_as::<
        _,
        (
            String,
            String,
            String,
            Option<f64>,
            Option<f64>,
            String,
            i32,
            String,
            bool,
            Option<String>,
            Option<NaiveDateTime>,
            String,
            Option<NaiveDateTime>,
            NaiveDateTime,
            NaiveDateTime,
        ),
    >(
        "SELECT jp.id, jp.title, jp.description, jp.salary_min::float8 AS salary_min, \
         jp.salary_max::float8 AS salary_max, jp.department, jp.headcount, \
         jp.status::text AS status, jp.is_featured, jp.public_link, jp.deadline, \
         jp.created_by_id, jp.deleted_at, jp.created_at, jp.updated_at \
         FROM job_postings jp WHERE jp.id = $1",
    )
    .bind(&app.job_id)
    .fetch_optional(&state.db)
    .await?
    .map(
        |(
            id,
            title,
            description,
            salary_min,
            salary_max,
            department,
            headcount,
            status,
            is_featured,
            public_link,
            deadline,
            created_by_id,
            deleted_at,
            created_at,
            updated_at,
        )| {
            json!({
                "id": id,
                "title": title,
                "description": description,
                "salaryMin": salary_min,
                "salaryMax": salary_max,
                "department": department,
                "headcount": headcount,
                "status": status,
                "isFeatured": is_featured,
                "publicLink": public_link,
                "deadline": deadline.map(|d| iso(&d)),
                "createdById": created_by_id,
                "deletedAt": deleted_at.map(|d| iso(&d)),
                "createdAt": iso(&created_at),
                "updatedAt": iso(&updated_at),
            })
        },
    );

    // evaluations {... , interviewer: {id, email}}
    let evals: Vec<(
        String,
        String,
        i32,
        i32,
        i32,
        f64,
        Option<String>,
        bool,
        NaiveDateTime,
        String,
        String,
    )> = sqlx::query_as(
        "SELECT e.id, e.application_id, e.skills_score, e.attitude_score, e.english_score, \
         e.overall_score, e.note, e.is_passed, e.created_at, u.id AS interviewer_id, \
         u.email AS interviewer_email \
         FROM evaluations e JOIN users u ON u.id = e.interviewer_id \
         WHERE e.application_id = $1 ORDER BY e.created_at",
    )
    .bind(&id)
    .fetch_all(&state.db)
    .await?;
    let evaluations: Vec<Value> = evals
        .iter()
        .map(
            |(
                id,
                application_id,
                skills_score,
                attitude_score,
                english_score,
                overall_score,
                note,
                is_passed,
                created_at,
                interviewer_id,
                interviewer_email,
            )| {
                json!({
                    "id": id,
                    "applicationId": application_id,
                    "interviewerId": interviewer_id,
                    "skillsScore": skills_score,
                    "attitudeScore": attitude_score,
                    "englishScore": english_score,
                    "overallScore": overall_score,
                    "note": note,
                    "isPassed": is_passed,
                    "createdAt": iso(created_at),
                    "interviewer": { "id": interviewer_id, "email": interviewer_email },
                })
            },
        )
        .collect();

    // interviews {..., assignments: [{userId, isPrimaryInterviewer, user: {id, email}}]}
    let ints: Vec<(
        String,
        String,
        String,
        NaiveDateTime,
        String,
        Option<String>,
        Option<String>,
        Option<String>,
        Option<String>,
        Option<bool>,
    )> = sqlx::query_as(
        "SELECT i.id, i.application_id, i.title, i.scheduled_at, i.format::text AS format, \
         i.meeting_link, i.status::text AS status, i.notes, ia.user_id AS assignment_user_id, \
         ia.is_primary_interviewer \
         FROM interviews i \
         LEFT JOIN interviewer_assignments ia ON ia.interview_id = i.id \
         WHERE i.application_id = $1 ORDER BY i.scheduled_at",
    )
    .bind(&id)
    .fetch_all(&state.db)
    .await?;
    let assign_user_ids: Vec<String> = ints.iter().filter_map(|r| r.8.clone()).collect();
    let mut user_map: std::collections::HashMap<String, Value> = std::collections::HashMap::new();
    if !assign_user_ids.is_empty() {
        let users: Vec<(String, String)> =
            sqlx::query_as("SELECT id, email FROM users WHERE id = ANY($1)")
                .bind(&assign_user_ids)
                .fetch_all(&state.db)
                .await?;
        for (uid, email) in users {
            user_map.insert(uid.clone(), json!({ "id": uid, "email": email }));
        }
    }
    let mut int_group: std::collections::HashMap<
        String,
        (
            String,
            String,
            NaiveDateTime,
            String,
            Option<String>,
            Option<String>,
            Option<String>,
        ),
    > = std::collections::HashMap::new();
    let mut int_assigns: std::collections::HashMap<String, Vec<Value>> =
        std::collections::HashMap::new();
    for (
        iid,
        app_id,
        title,
        scheduled_at,
        format,
        meeting_link,
        status,
        notes,
        user_id,
        is_primary,
    ) in ints
    {
        int_group.entry(iid.clone()).or_insert((
            app_id,
            title,
            scheduled_at,
            format,
            meeting_link,
            status,
            notes,
        ));
        if let Some(uid) = user_id {
            int_assigns.entry(iid).or_default().push(json!({
                "userId": uid,
                "isPrimaryInterviewer": is_primary.unwrap_or(false),
                "user": user_map.get(&uid).cloned().unwrap_or(Value::Null),
            }));
        }
    }
    let interviews: Vec<Value> = int_group
        .iter()
        .map(
            |(iid, (app_id, title, scheduled_at, format, meeting_link, status, notes))| {
                json!({
                    "id": iid,
                    "applicationId": app_id,
                    "title": title,
                    "scheduledAt": iso(scheduled_at),
                    "format": format,
                    "meetingLink": meeting_link,
                    "status": status,
                    "notes": notes,
                    "assignments": int_assigns.get(iid).cloned().unwrap_or_default(),
                })
            },
        )
        .collect();

    // offer {id,applicationId,salaryOffered,benefits,offerFileUrl,status,createdAt,updatedAt}
    let offer: Option<Value> = sqlx::query_as::<
        _,
        (
            String,
            String,
            Option<f64>,
            Option<String>,
            Option<String>,
            String,
            NaiveDateTime,
            NaiveDateTime,
        ),
    >(
        "SELECT id, application_id, salary_offered::float8 AS salary_offered, benefits, \
         offer_file_url, status::text AS status, created_at, updated_at \
         FROM offers WHERE application_id = $1",
    )
    .bind(&id)
    .fetch_optional(&state.db)
    .await?
    .map(
        |(
            id,
            application_id,
            salary_offered,
            benefits,
            offer_file_url,
            status,
            created_at,
            updated_at,
        )| {
            json!({
                "id": id,
                "applicationId": application_id,
                "salaryOffered": salary_offered,
                "benefits": benefits,
                "offerFileUrl": offer_file_url,
                "status": status,
                "createdAt": iso(&created_at),
                "updatedAt": iso(&updated_at),
            })
        },
    );

    // tests: true (full scalar)
    let tests: Vec<Value> = sqlx::query_as::<
        _,
        (
            String,
            String,
            String,
            Option<f64>,
            String,
            Option<NaiveDateTime>,
            NaiveDateTime,
        ),
    >(
        "SELECT id, application_id, test_url, score, status::text AS status, completed_at, \
         created_at FROM assessment_tests WHERE application_id = $1 ORDER BY created_at",
    )
    .bind(&id)
    .fetch_all(&state.db)
    .await?
    .iter()
    .map(
        |(id, application_id, test_url, score, status, completed_at, created_at)| {
            json!({
                "id": id,
                "applicationId": application_id,
                "testUrl": test_url,
                "score": score,
                "status": status,
                "completedAt": completed_at.map(|d| iso(&d)),
                "createdAt": iso(created_at),
            })
        },
    )
    .collect();

    let mut v = application_json(&app);
    let obj = v.as_object_mut().unwrap();
    obj.insert("candidate".into(), candidate);
    obj.insert("job".into(), job.unwrap_or(Value::Null));
    obj.insert("evaluations".into(), json!(evaluations));
    obj.insert("interviews".into(), json!(interviews));
    obj.insert("offer".into(), offer.unwrap_or(Value::Null));
    obj.insert("tests".into(), json!(tests));
    Ok(ok(&uri.to_string(), v))
}

// ---------------------------------------------------------------------
// PUT /applications/{id} (HR/ADMIN) + /status + /talent-pool
// ---------------------------------------------------------------------

#[derive(Deserialize, Default)]
#[serde(rename_all = "camelCase")]
struct UpdateApplicationDto {
    status: Option<String>,
    notes: Option<String>,
    is_talent_pool: Option<bool>,
    evaluation_score: Option<f64>,
}

/// Shared cho PUT :id và PUT :id/status — trả application + candidate + job (TS
/// include { candidate: true, job: true }).
async fn apply_update(
    state: &AppState,
    user: &AuthUser,
    uri: &str,
    id: &str,
    dto: UpdateApplicationDto,
    audit_action: String,
) -> Result<Json<Value>, AppError> {
    if let Some(status) = &dto.status {
        if !valid_status(status) {
            return Err(AppError::bad_request(format!(
                "Status must be one of: {}",
                APPLICATION_STATUSES.join(", ")
            )));
        }
    }
    if let Some(score) = dto.evaluation_score {
        if !(0.0..=5.0).contains(&score) {
            return Err(AppError::bad_request("evaluationScore phải từ 0 đến 5"));
        }
    }

    let cur = find_application(state, id)
        .await?
        .ok_or_else(|| AppError::not_found("Application not found"))?;

    let status = dto.status.clone().unwrap_or(cur.status);
    let notes = dto.notes.clone().or(cur.notes.clone());
    let is_talent_pool = dto.is_talent_pool.unwrap_or(cur.is_talent_pool);
    let evaluation_score = dto.evaluation_score.or(cur.evaluation_score);
    let now = Utc::now().naive_utc();

    let row: ApplicationRow = sqlx::query_as(
        "UPDATE applications SET status = $1::text::\"ApplicationStatus\", notes = $2, \
         is_talent_pool = $3, evaluation_score = $4, last_action_at = $5, updated_at = $5 \
         WHERE id = $6 \
         RETURNING id, candidate_id, job_id, status::text AS status, ai_matching_score, \
         ai_analysis, evaluation_score, is_talent_pool, notes, deleted_at, applied_at, \
         last_action_at, updated_at",
    )
    .bind(&status)
    .bind(&notes)
    .bind(is_talent_pool)
    .bind(evaluation_score)
    .bind(now)
    .bind(id)
    .fetch_one(&state.db)
    .await?;

    if status == APPLICATION_STATUS_REJECTED {
        // Mailer stub (module mailer ở R3).
        println!("[MAIL-STUB] rejection email for application {id}");
    }
    audit(
        state,
        Some(&user.id),
        &audit_action,
        "Application",
        id,
        json!({ "status": status, "notes": notes, "isTalentPool": is_talent_pool, "evaluationScore": evaluation_score }),
    )
    .await;

    let cand: Option<Value> = sqlx::query_as::<_, CandidateLite>(
        "SELECT c.id, c.full_name, c.phone, c.email, c.cv_url, c.google_id, c.avatar_url, \
         c.skills, c.expected_salary::float8 AS expected_salary, c.source::text AS source, \
         c.is_blacklisted, c.blacklist_reason, c.deleted_at, c.created_at, c.updated_at, \
         c.is_email_verified, c.email_verification_token, c.email_verification_expires \
         FROM candidates c WHERE c.id = $1",
    )
    .bind(&row.candidate_id)
    .fetch_optional(&state.db)
    .await?
    .map(|c| {
        json!({
            "id": c.id,
            "fullName": c.full_name,
            "phone": c.phone,
            "email": c.email,
            "cvUrl": c.cv_url,
            "googleId": c.google_id,
            "avatarUrl": c.avatar_url,
            "skills": c.skills,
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
    });

    let job: Option<Value> = sqlx::query_as::<
        _,
        (
            String,
            String,
            String,
            Option<f64>,
            Option<f64>,
            String,
            i32,
            String,
            bool,
            Option<String>,
            Option<NaiveDateTime>,
            String,
            Option<NaiveDateTime>,
            NaiveDateTime,
            NaiveDateTime,
        ),
    >(
        "SELECT jp.id, jp.title, jp.description, jp.salary_min::float8 AS salary_min, \
         jp.salary_max::float8 AS salary_max, jp.department, jp.headcount, \
         jp.status::text AS status, jp.is_featured, jp.public_link, jp.deadline, \
         jp.created_by_id, jp.deleted_at, jp.created_at, jp.updated_at \
         FROM job_postings jp WHERE jp.id = $1",
    )
    .bind(&row.job_id)
    .fetch_optional(&state.db)
    .await?
    .map(
        |(
            id,
            title,
            description,
            salary_min,
            salary_max,
            department,
            headcount,
            status,
            is_featured,
            public_link,
            deadline,
            created_by_id,
            deleted_at,
            created_at,
            updated_at,
        )| {
            json!({
                "id": id,
                "title": title,
                "description": description,
                "salaryMin": salary_min,
                "salaryMax": salary_max,
                "department": department,
                "headcount": headcount,
                "status": status,
                "isFeatured": is_featured,
                "publicLink": public_link,
                "deadline": deadline.map(|d| iso(&d)),
                "createdById": created_by_id,
                "deletedAt": deleted_at.map(|d| iso(&d)),
                "createdAt": iso(&created_at),
                "updatedAt": iso(&updated_at),
            })
        },
    );

    let mut v = application_json(&row);
    let obj = v.as_object_mut().unwrap();
    obj.insert("candidate".into(), cand.unwrap_or(Value::Null));
    obj.insert("job".into(), job.unwrap_or(Value::Null));
    Ok(ok(uri, v))
}

async fn update(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Path(id): Path<String>,
    Json(dto): Json<UpdateApplicationDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let audit_action = if dto.status.is_some() {
        format!("UPDATE_STATUS_{}", dto.status.as_deref().unwrap())
    } else {
        "UPDATE_NOTES".to_string()
    };
    apply_update(&state, &user, &uri.to_string(), &id, dto, audit_action).await
}

async fn update_status(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Path(id): Path<String>,
    body: Bytes,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let status = extract_field(body, "status").await?;
    if !valid_status(&status) {
        return Err(AppError::bad_request(format!(
            "Status must be one of: {}",
            APPLICATION_STATUSES.join(", ")
        )));
    }
    apply_update(
        &state,
        &user,
        &uri.to_string(),
        &id,
        UpdateApplicationDto {
            status: Some(status.clone()),
            ..Default::default()
        },
        format!("UPDATE_STATUS_{status}"),
    )
    .await
}

async fn toggle_talent_pool(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Path(id): Path<String>,
    body: Bytes,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let is_talent_pool = extract_bool_field(body, "isTalentPool").await?;
    let row: ApplicationRow = sqlx::query_as(
        "UPDATE applications SET is_talent_pool = $1, updated_at = $2 WHERE id = $3 \
         RETURNING id, candidate_id, job_id, status::text AS status, ai_matching_score, \
         ai_analysis, evaluation_score, is_talent_pool, notes, deleted_at, applied_at, \
         last_action_at, updated_at",
    )
    .bind(is_talent_pool)
    .bind(Utc::now().naive_utc())
    .bind(&id)
    .fetch_one(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), application_json(&row)))
}

// ---------------------------------------------------------------------
// POST /applications/{id}/analyze (HR/ADMIN — Gemini multimodal)
// ---------------------------------------------------------------------

/// Gọi Gemini generateContent (v1beta) với JD text + CV PDF inlineData.
/// Trả JSON parsed { score, analysis, strengths, gaps }.
async fn gemini_score_match(
    job_description: &str,
    cv_bytes: &[u8],
    model: &str,
    api_key: &str,
) -> Result<Value, AppError> {
    let instruction = format!(
        "Bạn là chuyên gia tuyển dụng. Hãy đánh giá mức độ phù hợp giữa Job Description và CV sau.\n\
         Trả về dưới dạng JSON thuần túy (không markdown).\n\
         Format: {{ \"score\": 0-100, \"analysis\": \"Phân tích ngắn\", \"strengths\": [], \"gaps\": [] }}\n\
         \n\
         JOB DESCRIPTION:\n\
         {job_description}\n\
         \n\
         CV ỨNG VIÊN:\n\
         (Nội dung CV nằm trong tệp PDF đính kèm)"
    );
    let body = json!({
        "contents": [{
            "parts": [
                { "text": instruction },
                { "inlineData": { "mimeType": "application/pdf", "data": base64_encode(cv_bytes) } }
            ]
        }]
    });
    let url = format!(
        "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    );
    let client = reqwest::Client::new();
    let resp = client
        .post(&url)
        .json(&body)
        .send()
        .await
        .map_err(|e| AppError::internal(format!("Gemini request lỗi: {e}")))?;
    let resp = resp
        .error_for_status()
        .map_err(|e| AppError::internal(format!("Gemini API lỗi: {e}")))?;
    let resp_json: Value = resp
        .json()
        .await
        .map_err(|e| AppError::internal(format!("Gemini response parse lỗi: {e}")))?;
    let text = resp_json["candidates"][0]["content"]["parts"][0]["text"]
        .as_str()
        .ok_or_else(|| AppError::internal("Gemini response thiếu text"))?
        .trim()
        .to_string();
    let clean = text
        .replace("```json", "")
        .replace("```", "")
        .trim()
        .to_string();
    let parsed: Value = serde_json::from_str(&clean)
        .map_err(|e| AppError::internal(format!("Gemini JSON parse lỗi: {e}: {clean}")))?;
    Ok(parsed)
}

async fn analyze(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Path(id): Path<String>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let Some(app) = find_application(&state, &id).await? else {
        return Err(AppError::not_found("Đơn ứng tuyển không tồnại"));
    };
    let job: Option<(String, String)> =
        sqlx::query_as("SELECT id, description FROM job_postings WHERE id = $1")
            .bind(&app.job_id)
            .fetch_optional(&state.db)
            .await?;
    let Some((_job_id, job_description)) = job else {
        return Err(AppError::not_found("Tin tuyển dụng không tồnại"));
    };
    let cv_row: Option<(Option<String>, Option<Vec<u8>>)> =
        sqlx::query_as("SELECT cv_url, cv_binary FROM candidates WHERE id = $1")
            .bind(&app.candidate_id)
            .fetch_optional(&state.db)
            .await?;
    let (cv_url, cv_binary) = cv_row.unwrap_or((None, None));
    let has_public_url = cv_url
        .as_deref()
        .map(|u| !u.starts_with("database://"))
        .unwrap_or(false);
    let mut cv_buffer = cv_binary.clone();

    // CV trên storage public → tải về (c/best-effort).
    if cv_buffer.is_none() {
        if let Some(url) = &cv_url {
            if has_public_url {
                if let Ok(r) = reqwest::Client::new().get(url).send().await {
                    if let Ok(b) = r.bytes().await {
                        cv_buffer = Some(b.to_vec());
                    }
                }
            }
        }
    }

    // 1) Điểm THẬT từ scoreMatch.
    let has_cv_content = cv_buffer.is_some() || has_public_url;
    let (match_result, real_score): (Value, Option<f64>) = if !has_cv_content {
        (
            json!({
                "score": 0,
                "analysis": "Lỗi: không đọc được nội dung CV để chấm điểm",
                "strengths": [],
                "gaps": [],
            }),
            None,
        )
    } else {
        let api_key = std::env::var("GEMINI_API_KEY")
            .ok()
            .filter(|k| !k.is_empty() && k != "PASTE_YOUR_GEMINI_API_KEY_HERE");
        let Some(api_key) = api_key else {
            return Err(AppError::bad_request("AI chưa cấu hình"));
        };
        let model = std::env::var("GEMINI_MODEL")
            .ok()
            .filter(|m| !m.is_empty())
            .unwrap_or_else(|| "gemini-2.0-flash-lite".to_string());
        let cv_bytes = cv_buffer
            .clone()
            .ok_or_else(|| AppError::internal("Không có dữ liệu CV để phân tích"))?;
        match gemini_score_match(&job_description, &cv_bytes, &model, &api_key).await {
            Ok(mut parsed) => {
                let score = parsed["score"].as_f64().unwrap_or(0.0);
                let analysis = parsed["analysis"].as_str().unwrap_or("").to_string();
                let match_failed = score == 0.0 || analysis.contains("Lỗi");
                if !parsed.is_object() {
                    parsed = json!({
                        "score": 0,
                        "analysis": "Lỗi AI phân tích",
                        "strengths": [],
                        "gaps": [],
                    });
                }
                (parsed, if match_failed { None } else { Some(score) })
            }
            Err(_) => (
                json!({
                    "score": 0,
                    "analysis": "Lỗi AI phân tích",
                    "strengths": [],
                    "gaps": [],
                }),
                None,
            ),
        }
    };

    // 2) Tóm tắt CV — deviation: bản port Rust bỏ qua summarizeCvForHR (AI call
    //    thứ hai); giữ summaryNote như TS khi không có nội dung CV.
    let mut ai_analysis = match_result;
    ai_analysis["fallback"] = Value::Bool(false);
    if !has_cv_content {
        ai_analysis["summaryNote"] =
            Value::String("Không đọc được nội dung CV nên chưa tóm tắt được.".to_string());
    }
    if real_score.is_none() {
        ai_analysis["scoreReason"] = Value::String(
            "Không lấy được điểm matching (thiếu nội dung CV hoặc AI lỗi)".to_string(),
        );
    }

    let updated: ApplicationRow = sqlx::query_as(
        "UPDATE applications SET ai_matching_score = $1, ai_analysis = $2, updated_at = $3 \
         WHERE id = $4 \
         RETURNING id, candidate_id, job_id, status::text AS status, ai_matching_score, \
         ai_analysis, evaluation_score, is_talent_pool, notes, deleted_at, applied_at, \
         last_action_at, updated_at",
    )
    .bind(real_score)
    .bind(sqlx::types::Json(ai_analysis.clone()))
    .bind(Utc::now().naive_utc())
    .bind(&id)
    .fetch_one(&state.db)
    .await?;

    audit(
        &state,
        Some(&user.id),
        "AI_ANALYSIS_COMPLETED",
        "Application",
        &id,
        json!({ "score": real_score, "hasCvContent": has_cv_content }),
    )
    .await;

    Ok(ok(&uri.to_string(), application_json(&updated)))
}

// ---------------------------------------------------------------------
// PUT /applications/{id}/offer-status (HR/ADMIN)
// ---------------------------------------------------------------------

/// Kiểm tra và đóng job nếu đã đủ người hoặc hết hạn (jobs.service.ts).
async fn check_and_close_job(state: &AppState, application_id: &str) -> Result<(), AppError> {
    let row: Option<(String, i32, Option<NaiveDateTime>, i64)> = sqlx::query_as(
        "SELECT jp.id, jp.headcount, jp.deadline, \
         (SELECT count(*) FROM applications a \
           JOIN offers o ON o.application_id = a.id \
           WHERE o.status = 'ACCEPTED' AND a.job_id = jp.id) AS hired_count \
         FROM job_postings jp \
         WHERE jp.id = (SELECT job_id FROM applications WHERE id = $1)",
    )
    .bind(application_id)
    .fetch_optional(&state.db)
    .await?;
    let Some((job_id, headcount, deadline, hired_count)) = row else {
        return Ok(());
    };
    let is_expired = deadline
        .map(|d| d < Utc::now().naive_utc())
        .unwrap_or(false);
    if hired_count >= headcount as i64 || is_expired {
        sqlx::query(
            "UPDATE job_postings SET status = $1::text::\"JobStatus\", updated_at = $2 WHERE id = $3",
        )
        .bind("CLOSED")
        .bind(Utc::now().naive_utc())
        .bind(&job_id)
        .execute(&state.db)
        .await?;
    }
    Ok(())
}

async fn update_offer_status(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Path(id): Path<String>,
    body: Bytes,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let status = extract_field(body, "status").await?;
    if ![
        OFFER_STATUS_PENDING,
        OFFER_STATUS_ACCEPTED,
        OFFER_STATUS_REJECTED,
    ]
    .contains(&status.as_str())
    {
        return Err(AppError::bad_request(format!(
            "Status must be one of: {OFFER_STATUS_PENDING}, {OFFER_STATUS_ACCEPTED}, {OFFER_STATUS_REJECTED}"
        )));
    }

    // TS fallback: prisma.offer.update bắn P2025 → 500 khi không có offer;
    // sqlx RowNotFound qua From<sqlx::Error> → 500. Giữ nguyên hành vi.
    let updated: (
        String,
        String,
        f64,
        Option<String>,
        Option<String>,
        String,
        NaiveDateTime,
        NaiveDateTime,
    ) = sqlx::query_as(
        "UPDATE offers SET status = $1::text::\"OfferStatus\", updated_at = $2 \
         WHERE application_id = $3 \
         RETURNING id, application_id, salary_offered::float8 AS salary_offered, benefits, \
         offer_file_url, status::text AS status, created_at, updated_at",
    )
    .bind(&status)
    .bind(Utc::now().naive_utc())
    .bind(&id)
    .fetch_one(&state.db)
    .await?;

    if status == OFFER_STATUS_ACCEPTED {
        check_and_close_job(&state, &id).await?;
    }

    let (
        oid,
        application_id,
        salary_offered,
        benefits,
        offer_file_url,
        offer_status,
        created_at,
        updated_at,
    ) = updated;
    Ok(ok(
        &uri.to_string(),
        json!({
            "id": oid,
            "applicationId": application_id,
            "salaryOffered": salary_offered,
            "benefits": benefits,
            "offerFileUrl": offer_file_url,
            "status": offer_status,
            "createdAt": iso(&created_at),
            "updatedAt": iso(&updated_at),
        }),
    ))
}
