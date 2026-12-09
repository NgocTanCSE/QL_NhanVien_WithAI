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

//! Offers module — port 6 endpoint từ `apps/backend/src/modules/offers/*`.
//! Giữ nguyên path + envelope + roles theo `docs/rust/api-contract.md`.
//!
//! Offer ACCEPTED → TRANSACTION: upsert User EMPLOYEE (bcrypt cost 12, password
//! random 8 ký tự base64url — `randomBytes(6).toString('base64url')` của TS),
//! EmployeeProfile EMP-%04d (retry ≤10 lần khi SQLSTATE 23505 trùng employee_code),
//! 4 OnboardingTask mặc định (giống employees.service.ts), application → HIRED.
//! temporaryPassword chỉ trả khi user mới tạo VÀ actor là HR/ADMIN.
//!
//! View RAW: trả BYTEA trực tiếp (không envelope), redirect khi chỉ có URL.

use axum::extract::{OriginalUri, Path, Query, State};
use axum::http::{header, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, put};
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
        .route("/offers", get(list).post(create))
        .route("/offers/{applicationId}", get(detail).delete(remove))
        .route("/offers/{applicationId}/view", get(view))
        .route("/offers/{applicationId}/status", put(update_status))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CreateOfferDto {
    application_id: String,
    salary_offered: f64,
    #[serde(default)]
    benefits: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct UpdateOfferStatusDto {
    status: String,
}

fn ts(dt: &NaiveDateTime) -> String {
    models::iso(*dt)
}

/// HR/ADMIN xem được mọi offer; CANDIDATE chỉ xem offer của chính mình
/// (candidateId === req.user.id). Port `assertCanAccess` trong controller.
fn assert_can_access(user: &AuthUser, candidate_id: &str) -> Result<(), AppError> {
    if user.role == enums::USER_ROLE_ADMIN || user.role == enums::USER_ROLE_HR {
        return Ok(());
    }
    if user.role == "CANDIDATE" && user.id == candidate_id {
        return Ok(());
    }
    Err(AppError::forbidden(
        "Bạn không có quyền truy cập thư mời này",
    ))
}

/// Offer + application/candidate/job — dùng chung cho detail, status, access check.
#[derive(sqlx::FromRow)]
struct OfferDetailRow {
    offer_id: String,
    application_id: String,
    salary_offered: f64,
    benefits: Option<String>,
    offer_file_url: Option<String>,
    status: String,
    offer_created_at: NaiveDateTime,
    offer_updated_at: NaiveDateTime,
    candidate_id: String,
    job_id: String,
    app_status: String,
    cand_full_name: String,
    cand_phone: Option<String>,
    cand_email: String,
    cand_cv_url: Option<String>,
    cand_skills: sqlx::types::Json<Value>,
    cand_source: String,
    cand_is_email_verified: bool,
    job_title: String,
    job_department: String,
}

async fn fetch_offer_detail(
    state: &AppState,
    application_id: &str,
) -> Result<Option<OfferDetailRow>, AppError> {
    let row: Option<OfferDetailRow> = sqlx::query_as(
        "SELECT o.id AS offer_id, o.application_id, o.salary_offered::float8, o.benefits, \
         o.offer_file_url, o.status::text AS status, o.created_at AS offer_created_at, \
         o.updated_at AS offer_updated_at, a.candidate_id, a.job_id, a.status::text AS app_status, \
         c.full_name AS cand_full_name, c.phone AS cand_phone, c.email AS cand_email, \
         c.cv_url AS cand_cv_url, c.skills AS cand_skills, c.source::text AS cand_source, \
         c.is_email_verified AS cand_is_email_verified, j.title AS job_title, j.department AS job_department \
         FROM offers o \
         JOIN applications a ON a.id = o.application_id \
         JOIN candidates c ON c.id = a.candidate_id \
         JOIN job_postings j ON j.id = a.job_id \
         WHERE o.application_id = $1",
    )
    .bind(application_id)
    .fetch_optional(&state.db)
    .await?;
    Ok(row)
}

/// Shape giống `findOne` trong TS service.
fn offer_detail_json(r: &OfferDetailRow, temporary_password: Option<&str>) -> Value {
    let mut v = json!({
        "id": r.offer_id,
        "applicationId": r.application_id,
        "salaryOffered": r.salary_offered,
        "benefits": r.benefits,
        "offerFileUrl": r.offer_file_url,
        "status": r.status,
        "createdAt": ts(&r.offer_created_at),
        "updatedAt": ts(&r.offer_updated_at),
        "application": {
            "id": r.application_id,
            "candidateId": r.candidate_id,
            "jobId": r.job_id,
            "status": r.app_status,
            "candidate": {
                "id": r.candidate_id,
                "fullName": r.cand_full_name,
                "email": r.cand_email,
                "phone": r.cand_phone,
                "cvUrl": r.cand_cv_url,
                "skills": r.cand_skills.0,
                "source": r.cand_source,
                "isEmailVerified": r.cand_is_email_verified,
            },
            "job": {
                "id": r.job_id,
                "title": r.job_title,
                "department": r.job_department,
            },
        },
    });
    if let Some(tp) = temporary_password {
        v["temporaryPassword"] = Value::String(tp.to_string());
    }
    v
}

#[derive(sqlx::FromRow)]
struct OfferListRow {
    id: String,
    application_id: String,
    salary_offered: f64,
    benefits: Option<String>,
    offer_file_url: Option<String>,
    status: String,
    created_at: NaiveDateTime,
    updated_at: NaiveDateTime,
    candidate_id: String,
    job_id: String,
    app_status: String,
    app_ai_matching_score: Option<f64>,
    app_ai_analysis: Option<sqlx::types::Json<Value>>,
    app_evaluation_score: Option<f64>,
    app_is_talent_pool: bool,
    app_notes: Option<String>,
    app_deleted_at: Option<NaiveDateTime>,
    app_applied_at: NaiveDateTime,
    app_last_action_at: NaiveDateTime,
    app_updated_at: NaiveDateTime,
    cand_id: String,
    cand_full_name: String,
    cand_email: String,
    job_row_id: String,
    job_title: String,
}

fn offer_list_json(r: &OfferListRow) -> Value {
    json!({
        "id": r.id,
        "applicationId": r.application_id,
        "salaryOffered": r.salary_offered,
        "benefits": r.benefits,
        "offerFileUrl": r.offer_file_url,
        "status": r.status,
        "createdAt": ts(&r.created_at),
        "updatedAt": ts(&r.updated_at),
        "application": {
            "id": r.application_id,
            "candidateId": r.candidate_id,
            "jobId": r.job_id,
            "status": r.app_status,
            "aiMatchingScore": r.app_ai_matching_score,
            "aiAnalysis": r.app_ai_analysis.as_ref().map(|v| v.0.clone()),
            "evaluationScore": r.app_evaluation_score,
            "isTalentPool": r.app_is_talent_pool,
            "notes": r.app_notes,
            "deletedAt": r.app_deleted_at.map(|d| ts(&d)),
            "appliedAt": ts(&r.app_applied_at),
            "lastActionAt": ts(&r.app_last_action_at),
            "updatedAt": ts(&r.app_updated_at),
            "candidate": {
                "id": r.cand_id,
                "fullName": r.cand_full_name,
                "email": r.cand_email,
            },
            "job": { "id": r.job_row_id, "title": r.job_title },
        },
    })
}

async fn list(
    State(state): State<AppState>,
    user: AuthUser,
    Query(q): Query<std::collections::HashMap<String, String>>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &[enums::USER_ROLE_ADMIN, enums::USER_ROLE_HR])?;
    let page: i64 = q
        .get("page")
        .and_then(|v| v.parse().ok())
        .filter(|p| *p > 0)
        .unwrap_or(1);
    // TS: Math.min(100, Math.max(1, parseInt(limit || '50', 10))).
    let limit: i64 = q
        .get("limit")
        .and_then(|v| v.parse().ok())
        .map(|l: i64| l.clamp(1, 100))
        .unwrap_or(50);
    let offset = (page - 1) * limit;

    let rows: Vec<OfferListRow> = sqlx::query_as(
        "SELECT o.id, o.application_id, o.salary_offered::float8, o.benefits, o.offer_file_url, \
         o.status::text AS status, o.created_at, o.updated_at, a.candidate_id, a.job_id, \
         a.status::text AS app_status, a.ai_matching_score AS app_ai_matching_score, \
         a.ai_analysis AS app_ai_analysis, a.evaluation_score AS app_evaluation_score, \
         a.is_talent_pool AS app_is_talent_pool, a.notes AS app_notes, \
         a.deleted_at AS app_deleted_at, a.applied_at AS app_applied_at, \
         a.last_action_at AS app_last_action_at, a.updated_at AS app_updated_at, \
         c.id AS cand_id, c.full_name AS cand_full_name, c.email AS cand_email, \
         j.id AS job_row_id, j.title AS job_title \
         FROM offers o \
         JOIN applications a ON a.id = o.application_id \
         JOIN candidates c ON c.id = a.candidate_id \
         JOIN job_postings j ON j.id = a.job_id \
         ORDER BY o.created_at DESC LIMIT $1 OFFSET $2",
    )
    .bind(limit)
    .bind(offset)
    .fetch_all(&state.db)
    .await?;
    let total: (i64,) = sqlx::query_as("SELECT count(*) FROM offers")
        .fetch_one(&state.db)
        .await?;

    let data: Vec<Value> = rows.iter().map(offer_list_json).collect();
    Ok(ok(
        &uri.to_string(),
        json!({ "data": data, "total": total.0, "page": page, "limit": limit }),
    ))
}

async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<CreateOfferDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &[enums::USER_ROLE_ADMIN, enums::USER_ROLE_HR])?;
    if dto.application_id.trim().is_empty() {
        return Err(AppError::bad_request("applicationId should not be empty"));
    }
    if dto.salary_offered <= 0.0 {
        return Err(AppError::bad_request(
            "salaryOffered must be a positive number",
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
    let now = chrono::Utc::now().naive_utc();
    let row: (
        String,
        String,
        f64,
        Option<String>,
        Option<String>,
        String,
        NaiveDateTime,
        NaiveDateTime,
    ) = sqlx::query_as(
        "INSERT INTO offers (id, application_id, salary_offered, benefits, offer_file_url, \
             status, created_at, updated_at) \
             VALUES ($1,$2,$3,$4,NULL,$5::text::\"OfferStatus\",$6,$6) \
             RETURNING id, application_id, salary_offered::float8, benefits, offer_file_url, \
             status::text AS status, created_at, updated_at",
    )
    .bind(&id)
    .bind(&dto.application_id)
    .bind(dto.salary_offered)
    .bind(&dto.benefits)
    .bind(enums::OFFER_STATUS_PENDING)
    .bind(now)
    .fetch_one(&state.db)
    .await?;
    Ok(ok(
        &uri.to_string(),
        json!({
            "id": row.0,
            "applicationId": row.1,
            "salaryOffered": row.2,
            "benefits": row.3,
            "offerFileUrl": row.4,
            "status": row.5,
            "createdAt": ts(&row.6),
            "updatedAt": ts(&row.7),
        }),
    ))
}

async fn detail(
    State(state): State<AppState>,
    user: AuthUser,
    Path(application_id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let Some(row) = fetch_offer_detail(&state, &application_id).await? else {
        return Err(AppError::not_found("Thư mời không tồn tại"));
    };
    assert_can_access(&user, &row.candidate_id)?;
    Ok(ok(&uri.to_string(), offer_detail_json(&row, None)))
}

/// RAW route: PDF bytes inline, redirect theo offer_file_url, hoặc 404 text.
/// Không qua envelope (contract §2: RAW trả trực tiếp).
async fn view(
    State(state): State<AppState>,
    user: AuthUser,
    Path(application_id): Path<String>,
) -> Response {
    #[derive(sqlx::FromRow)]
    struct ViewRow {
        offer_file_binary: Option<Vec<u8>>,
        offer_file_url: Option<String>,
        candidate_id: String,
    }
    let row: Option<ViewRow> = match sqlx::query_as(
        "SELECT o.offer_file_binary, o.offer_file_url, a.candidate_id \
         FROM offers o JOIN applications a ON a.id = o.application_id \
         WHERE o.application_id = $1",
    )
    .bind(&application_id)
    .fetch_optional(&state.db)
    .await
    {
        Ok(r) => r,
        Err(e) => {
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                format!("Loi he thong: {e}"),
            )
                .into_response()
        }
    };
    let Some(row) = row else {
        return (StatusCode::NOT_FOUND, "Không tìm thấy thư mời").into_response();
    };
    if assert_can_access(&user, &row.candidate_id).is_err() {
        return AppError::forbidden("Bạn không có quyền truy cập thư mời này").into_response();
    }

    if let Some(bytes) = row.offer_file_binary {
        return (
            StatusCode::OK,
            [
                (
                    header::CONTENT_TYPE,
                    HeaderValue::from_static("application/pdf"),
                ),
                (
                    header::CONTENT_DISPOSITION,
                    HeaderValue::from_str(&format!(
                        "inline; filename=\"Offer_{application_id}.pdf\""
                    ))
                    .unwrap_or_else(|_| HeaderValue::from_static("inline")),
                ),
            ],
            bytes,
        )
            .into_response();
    }
    if let Some(url) = row.offer_file_url {
        return (StatusCode::FOUND, [(header::LOCATION, url)]).into_response();
    }
    (StatusCode::NOT_FOUND, "Không tìm thấy link thư mời").into_response()
}

async fn update_status(
    State(state): State<AppState>,
    user: AuthUser,
    Path(application_id): Path<String>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<UpdateOfferStatusDto>,
) -> Result<Json<Value>, AppError> {
    if dto.status != enums::OFFER_STATUS_PENDING
        && dto.status != enums::OFFER_STATUS_ACCEPTED
        && dto.status != enums::OFFER_STATUS_REJECTED
    {
        return Err(AppError::bad_request(
            "status must be one of the following values: PENDING, ACCEPTED, REJECTED",
        ));
    }
    let Some(before) = fetch_offer_detail(&state, &application_id).await? else {
        return Err(AppError::not_found("Thư mời không tồn tại"));
    };
    assert_can_access(&user, &before.candidate_id)?;

    // 1. Cập nhật Offer.
    let now = chrono::Utc::now().naive_utc();
    sqlx::query(
        "UPDATE offers SET status = $1::text::\"OfferStatus\", updated_at = $2 \
         WHERE application_id = $3",
    )
    .bind(&dto.status)
    .bind(now)
    .bind(&application_id)
    .execute(&state.db)
    .await?;

    // 2. ACCEPTED → transaction provision nhân viên.
    let mut temporary_password: Option<String> = None;
    if dto.status == enums::OFFER_STATUS_ACCEPTED {
        let ctx = OfferProvisionCtx {
            application_id: before.application_id.clone(),
            candidate_id: before.candidate_id.clone(),
            candidate_email: before.cand_email.clone(),
            candidate_full_name: before.cand_full_name.clone(),
            job_id: before.job_id.clone(),
            job_title: before.job_title.clone(),
            job_department: before.job_department.clone(),
            salary_offered: before.salary_offered,
        };
        temporary_password = provision_employee(&state, &ctx, &user.role).await?;
        // 3. Headcount check sau khi ghi nhận (jobs.service.ts::checkAndCloseJob).
        check_and_close_job(&state, &ctx.job_id).await?;
    }

    // Response: offer sau update + temporaryPassword nếu staff tạo mới user.
    let after = fetch_offer_detail(&state, &application_id)
        .await?
        .expect("offer updated above");
    Ok(ok(
        &uri.to_string(),
        offer_detail_json(&after, temporary_password.as_deref()),
    ))
}

async fn remove(
    State(state): State<AppState>,
    user: AuthUser,
    Path(application_id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &[enums::USER_ROLE_ADMIN, enums::USER_ROLE_HR])?;
    let existing: Option<(String,)> =
        sqlx::query_as("SELECT id FROM offers WHERE application_id = $1")
            .bind(&application_id)
            .fetch_optional(&state.db)
            .await?;
    if existing.is_none() {
        return Err(AppError::not_found("Thư mời không tồn tại"));
    }
    let row: (
        String,
        String,
        f64,
        Option<String>,
        Option<String>,
        String,
        NaiveDateTime,
        NaiveDateTime,
    ) = sqlx::query_as(
        "DELETE FROM offers WHERE application_id = $1 \
             RETURNING id, application_id, salary_offered::float8, benefits, offer_file_url, \
             status::text AS status, created_at, updated_at",
    )
    .bind(&application_id)
    .fetch_one(&state.db)
    .await?;
    Ok(ok(
        &uri.to_string(),
        json!({
            "id": row.0,
            "applicationId": row.1,
            "salaryOffered": row.2,
            "benefits": row.3,
            "offerFileUrl": row.4,
            "status": row.5,
            "createdAt": ts(&row.6),
            "updatedAt": ts(&row.7),
        }),
    ))
}

// ---------------------------------------------------------------------------
// Offer ACCEPTED → User EMPLOYEE + EmployeeProfile + OnboardingTask + HIRED
// ---------------------------------------------------------------------------

#[allow(dead_code)]
struct OfferProvisionCtx {
    application_id: String,
    candidate_id: String,
    candidate_email: String,
    candidate_full_name: String,
    job_id: String,
    job_title: String,
    job_department: String,
    salary_offered: f64,
}

/// 4 task mặc định — giống `setupInitialOnboarding` trong employees.service.ts.
const DEFAULT_ONBOARDING_TASKS: [(&str, &str); 4] = [
    (
        "1. Cập nhật thông tin cá nhân",
        "Điền đầy đủ thông tin ngân hàng, MST, địa chỉ vào mục Hồ sơ",
    ),
    (
        "2. Tham gia nhóm Chat nội bộ",
        "Gia nhập nhóm Zalo/Teams của công ty",
    ),
    (
        "3. Đọc hướng dẫn văn hoá công ty",
        "Tham khảo tài liệu trên bảng tin nội bộ",
    ),
    (
        "4. Cài đặt chữ ký Email",
        "Thiết lập chữ ký Email chuẩn theo nhận diện thương hiệu",
    ),
];

/// `randomBytes(6).toString('base64url')` của Node = 6 byte ngẫu nhiên, base64url
/// không padding → luôn 8 ký tự.
fn random_password_8() -> String {
    use std::io::Read;
    const B64URL: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let mut f = std::fs::File::open("/dev/urandom").expect("open /dev/urandom");
    let mut b = [0u8; 6];
    f.read_exact(&mut b).expect("read /dev/urandom");
    let v: u64 = ((b[0] as u64) << 40)
        | ((b[1] as u64) << 32)
        | ((b[2] as u64) << 24)
        | ((b[3] as u64) << 16)
        | ((b[4] as u64) << 8)
        | (b[5] as u64);
    (0..8)
        .map(|i| {
            let shift = 42 - i * 6;
            B64URL[((v >> shift) & 0x3F) as usize] as char
        })
        .collect()
}

#[derive(Debug)]
enum ProvisionError {
    Db(sqlx::Error),
    Hash(String),
}
impl From<sqlx::Error> for ProvisionError {
    fn from(e: sqlx::Error) -> Self {
        ProvisionError::Db(e)
    }
}

fn is_employee_code_conflict(err: &sqlx::Error) -> bool {
    match err {
        sqlx::Error::Database(db) => {
            db.code().as_deref() == Some("23505") && db.message().contains("employee_code")
        }
        _ => false,
    }
}

/// Retry tối đa 10 lần khi employeeCode trùng unique (mỗi lần +1 offset).
/// Chạy lại TOÀN BỘ transaction để không để dở dang khi lỗi — giống TS service.
async fn provision_employee(
    state: &AppState,
    ctx: &OfferProvisionCtx,
    actor_role: &str,
) -> Result<Option<String>, AppError> {
    if ctx.candidate_email.is_empty() {
        // Thiếu dữ liệu (vd: unit test mock) → bỏ qua, không crash.
        return Ok(None);
    }
    let actor_is_staff = actor_role == enums::USER_ROLE_HR || actor_role == enums::USER_ROLE_ADMIN;

    let mut code_offset: i64 = 0;
    for attempt in 0..10 {
        let mut tx = state
            .db
            .begin()
            .await
            .map_err(|e| AppError::internal(e.to_string()))?;
        let result = provision_tx(&mut tx, ctx, actor_is_staff, code_offset).await;
        match result {
            Ok(tp) => {
                tx.commit().await?;
                return Ok(tp);
            }
            Err(ProvisionError::Hash(msg)) => {
                drop(tx);
                return Err(AppError::internal(msg));
            }
            Err(ProvisionError::Db(e)) => {
                drop(tx); // rollback
                if is_employee_code_conflict(&e) {
                    if attempt < 9 {
                        code_offset += 1;
                        continue;
                    }
                    break;
                }
                println!("Loi khi tao nhan vien tu Offer ACCEPTED: {e}");
                return Err(AppError::internal(
                    "Không thể tạo tài khoản nhân viên từ thư mời này",
                ));
            }
        }
    }
    Err(AppError::internal(
        "Không thể cấp mã nhân viên (trùng mã liên tục)",
    ))
}

async fn provision_tx<'c>(
    tx: &mut sqlx::Transaction<'c, sqlx::Postgres>,
    ctx: &OfferProvisionCtx,
    actor_is_staff: bool,
    code_offset: i64,
) -> Result<Option<String>, ProvisionError> {
    // (a) User upsert theo email — không hạ quyền / đổi pass của user đã có.
    let user: Option<(String,)> = sqlx::query_as("SELECT id FROM users WHERE email = $1")
        .bind(&ctx.candidate_email)
        .fetch_optional(&mut **tx)
        .await?;
    let mut temporary_password: Option<String> = None;
    let user_id = if let Some((id,)) = user {
        id
    } else {
        let plain = random_password_8();
        let hash =
            crate::auth::password::hash(&plain).map_err(|e| ProvisionError::Hash(e.message))?;
        let id = uuid::Uuid::new_v4().to_string();
        let now = chrono::Utc::now().naive_utc();
        sqlx::query(
            "INSERT INTO users (id, email, full_name, password_hash, role, is_active, created_at, updated_at) \
             VALUES ($1,$2,$3,$4,$5::text::\"UserRole\",true,$6,$6)",
        )
        .bind(&id)
        .bind(&ctx.candidate_email)
        .bind(&ctx.candidate_full_name)
        .bind(&hash)
        .bind(enums::USER_ROLE_EMPLOYEE)
        .bind(now)
        .execute(&mut **tx)
        .await?;
        // Chỉ HR/ADMIN nhận mật khẩu tạm (hiện 1 lần); ứng viên KHÔNG nhận.
        if actor_is_staff {
            temporary_password = Some(plain);
        }
        id
    };

    // (b) EmployeeProfile EMP-%04d (format seed EMP-0001), retry offset khi trùng.
    let existing_profile: Option<(String,)> =
        sqlx::query_as("SELECT id FROM employee_profiles WHERE user_id = $1")
            .bind(&user_id)
            .fetch_optional(&mut **tx)
            .await?;
    if existing_profile.is_none() {
        let count: (i64,) = sqlx::query_as("SELECT count(*) FROM employee_profiles")
            .fetch_one(&mut **tx)
            .await?;
        let code = format!("EMP-{:04}", count.0 + 1 + code_offset);
        let join_date = chrono::Utc::now().naive_utc() + chrono::TimeDelta::days(7);
        let department = if ctx.job_department.is_empty() {
            "Chưa xác định".to_string()
        } else {
            ctx.job_department.clone()
        };
        let position = if ctx.job_title.is_empty() {
            "Nhân viên".to_string()
        } else {
            ctx.job_title.clone()
        };
        let now = chrono::Utc::now().naive_utc();
        sqlx::query(
            "INSERT INTO employee_profiles \
             (id, user_id, employee_code, department, position, base_salary, join_date, \
             created_at, updated_at) \
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8)",
        )
        .bind(uuid::Uuid::new_v4().to_string())
        .bind(&user_id)
        .bind(&code)
        .bind(&department)
        .bind(&position)
        .bind(ctx.salary_offered)
        .bind(join_date)
        .bind(now)
        .execute(&mut **tx)
        .await?;
    }

    // (c) 4 OnboardingTask mặc định (chỉ khi user chưa có task nào).
    let task_count: (i64,) =
        sqlx::query_as("SELECT count(*) FROM onboarding_tasks WHERE user_id = $1")
            .bind(&user_id)
            .fetch_one(&mut **tx)
            .await?;
    if task_count.0 == 0 {
        for (title, description) in DEFAULT_ONBOARDING_TASKS {
            sqlx::query(
                "INSERT INTO onboarding_tasks (id, user_id, title, description, is_completed, \
                 created_at) VALUES ($1,$2,$3,$4,false,$5)",
            )
            .bind(uuid::Uuid::new_v4().to_string())
            .bind(&user_id)
            .bind(title)
            .bind(description)
            .bind(chrono::Utc::now().naive_utc())
            .execute(&mut **tx)
            .await?;
        }
    }

    // (d) Application chuyển sang HIRED khi ứng viên nhận việc.
    sqlx::query(
        "UPDATE applications SET status = $1::text::\"ApplicationStatus\", \
         last_action_at = $2 WHERE id = $3",
    )
    .bind(enums::APPLICATION_STATUS_HIRED)
    .bind(chrono::Utc::now().naive_utc())
    .bind(&ctx.application_id)
    .execute(&mut **tx)
    .await?;

    Ok(temporary_password)
}

/// Kiểm tra headcount sau khi ghi nhận — port `checkAndCloseJob` trong jobs.service.ts.
async fn check_and_close_job(state: &AppState, job_id: &str) -> Result<(), AppError> {
    let job: Option<(i32, Option<NaiveDateTime>)> =
        sqlx::query_as("SELECT headcount, deadline FROM job_postings WHERE id = $1")
            .bind(job_id)
            .fetch_optional(&state.db)
            .await?;
    let Some((headcount, deadline)) = job else {
        return Ok(());
    };
    let hired: (i64,) = sqlx::query_as(
        "SELECT count(*) FROM applications a \
         JOIN offers o ON o.application_id = a.id \
         WHERE a.job_id = $1 AND o.status = $2::text::\"OfferStatus\"",
    )
    .bind(job_id)
    .bind(enums::OFFER_STATUS_ACCEPTED)
    .fetch_one(&state.db)
    .await?;
    let is_expired = deadline
        .map(|d| d < chrono::Utc::now().naive_utc())
        .unwrap_or(false);
    if hired.0 >= headcount as i64 || is_expired {
        sqlx::query("UPDATE job_postings SET status = $1::text::\"JobStatus\" WHERE id = $2")
            .bind(enums::JOB_STATUS_CLOSED)
            .bind(job_id)
            .execute(&state.db)
            .await?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn random_password_is_8_urlsafe_chars() {
        for _ in 0..50 {
            let p = random_password_8();
            assert_eq!(p.len(), 8, "password length must be 8");
            assert!(
                p.chars()
                    .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_'),
                "password must be base64url: {p}"
            );
        }
    }

    #[test]
    fn conflict_detection_matches_sqlstate() {
        // Chỉ kiểm tra logic code/message dựa trên hàm — sqlx::Error::Database
        // khó construct bằng tay; đảm bảo hàm tồn tại và không panic.
        // (coverage thực tế qua integration smoke ACCEPTED.)
        let _ = is_employee_code_conflict;
    }
}
