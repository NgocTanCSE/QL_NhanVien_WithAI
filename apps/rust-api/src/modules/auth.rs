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

//! Auth module — port 15 endpoint từ `apps/backend/src/modules/auth/auth.controller.ts`.
//! Giữ nguyên path + envelope + cookie như contract (xem docs/rust/api-contract.md).
//!
//! Ghi chú: cột enum PG (`UserRole`, `CandidateSource`...) phải cast `::text` khi SELECT
//! và `$n::text::"UserRole"` khi INSERT (SQLx runtime không tự map).

use std::collections::HashMap;

use axum::extract::{OriginalUri, Query, State};
use axum::http::{header, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{delete, get, post};
use axum::{Json, Router};
use chrono::{NaiveDateTime, Utc};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::auth::{jwt, password};
use crate::error::AppError;
use crate::response::{iso_z, ok};
use crate::state::AppState;

const COOKIE_NAME: &str = "ats_access_token";
const COOKIE_MAX_AGE: u64 = 7 * 24 * 60 * 60;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/auth/login", post(login))
        .route("/auth/logout", post(logout))
        .route("/auth/google", get(google_redirect))
        .route("/auth/google/callback", get(google_callback))
        .route("/auth/verify", get(verify_redirect))
        .route("/auth/verify-email", get(verify_json))
        .route("/auth/me", get(me))
        .route("/auth/register", post(register))
        .route("/auth/change-password", post(change_password))
        .route("/auth/forgot-password", post(forgot_password))
        .route("/auth/reset-password", post(reset_password))
        .route("/auth/users", get(list_users))
        .route("/auth/candidates", get(list_candidates))
        .route("/auth/users/{id}/role", post(update_user_role))
        .route("/auth/users/{id}", delete(delete_user))
}

#[derive(Deserialize)]
struct LoginDto {
    email: String,
    password: String,
}

#[derive(Deserialize)]
struct RegisterDto {
    email: String,
    role: String,
}

#[derive(Deserialize)]
struct ChangePasswordDto {
    #[serde(rename = "oldPassword")]
    old_password: String,
    #[serde(rename = "newPassword")]
    new_password: String,
}

#[derive(Deserialize)]
struct ForgotPasswordDto {
    email: String,
}

#[derive(Deserialize)]
struct ResetPasswordDto {
    token: String,
    #[serde(rename = "newPassword")]
    new_password: String,
}

fn cookie_header(token: &str, clear: bool, secure: bool) -> String {
    if clear {
        format!("{COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0")
    } else {
        format!(
            "{COOKIE_NAME}={token}; HttpOnly; Path=/; SameSite=Lax; Max-Age={COOKIE_MAX_AGE}{}",
            if secure { "; Secure" } else { "" }
        )
    }
}

fn with_set_cookie(mut res: Response, cookie: String) -> Response {
    if let Ok(v) = HeaderValue::from_str(&cookie) {
        res.headers_mut().append(header::SET_COOKIE, v);
    }
    res
}

fn redirect(location: String) -> Response {
    (StatusCode::FOUND, [(header::LOCATION, location)]).into_response()
}

/// Audit log best-effort (không làm fail request — giống audit.log cũ).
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

async fn find_user_by_email(state: &AppState, email: &str) -> Result<Option<UserRow>, AppError> {
    let row: Option<UserRow> = sqlx::query_as(
        "SELECT id, email, password_hash, role::text AS role, full_name, is_active \
         FROM users WHERE email = $1",
    )
    .bind(email)
    .fetch_optional(&state.db)
    .await?;
    Ok(row)
}

#[derive(sqlx::FromRow)]
struct UserRow {
    id: String,
    email: String,
    password_hash: Option<String>,
    role: String,
    #[allow(dead_code)]
    full_name: Option<String>,
    #[allow(dead_code)]
    is_active: bool,
}

async fn login(
    State(state): State<AppState>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<LoginDto>,
) -> Result<Response, AppError> {
    let email = dto.email.trim().to_string();
    if email.is_empty() || dto.password.len() < 4 {
        return Err(AppError::bad_request("Email hoac mat khau khong hop le"));
    }

    state.brute.check(&email)?;

    let Some(user) = find_user_by_email(&state, &email).await? else {
        state.brute.record_failure(&email);
        return Err(AppError::unauthorized("Email hoac mat khau khong dung"));
    };

    let hash = user.password_hash.clone().unwrap_or_default();
    if !password::verify(&dto.password, &hash)? {
        state.brute.record_failure(&email);
        return Err(AppError::unauthorized("Email hoac mat khau khong dung"));
    }

    state.brute.reset(&email);

    audit(
        &state,
        Some(&user.id),
        "LOGIN_SUCCESS",
        "User",
        &user.id,
        json!({ "email": user.email, "role": user.role }),
    )
    .await;

    let token = jwt::encode(
        &user.id,
        &user.email,
        &user.role,
        &state.config.jwt_secret,
        state.config.jwt_expires_in,
    )
    .map_err(|e| AppError::internal(e.to_string()))?;

    let body = ok(
        &uri.to_string(),
        json!({
            "accessToken": token,
            "user": { "id": user.id, "email": user.email, "role": user.role }
        }),
    );
    Ok(with_set_cookie(
        body.into_response(),
        cookie_header(&token, false, state.config.is_prod),
    ))
}

async fn logout(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Response, AppError> {
    audit(
        &state,
        Some(&user.id),
        "LOGOUT",
        "User",
        &user.id,
        json!({ "email": user.email }),
    )
    .await;
    let body = ok(
        &uri.to_string(),
        json!({ "success": true, "message": "Dang xuat thanh cong" }),
    );
    Ok(with_set_cookie(
        body.into_response(),
        cookie_header("", true, state.config.is_prod),
    ))
}

async fn me(OriginalUri(uri): OriginalUri, user: AuthUser) -> Json<Value> {
    ok(
        &uri.to_string(),
        json!({ "id": user.id, "email": user.email, "role": user.role }),
    )
}

async fn register(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<RegisterDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN"])?;
    let allowed = ["ADMIN", "HR", "INTERVIEWER", "EMPLOYEE"];
    if !allowed.contains(&dto.role.as_str()) {
        return Err(AppError::bad_request(format!(
            "Role must be one of: {}",
            allowed.join(", ")
        )));
    }
    let email = dto.email.trim().to_lowercase();
    if email.is_empty() {
        return Err(AppError::bad_request("Email khong hop le"));
    }
    let hash = password::hash("Welcome@123")?;
    let id = uuid::Uuid::new_v4().to_string();
    let now = Utc::now().naive_utc();
    let created: UserCreated = sqlx::query_as(
        "INSERT INTO users (id, email, password_hash, role, is_active, created_at, updated_at) \
         VALUES ($1,$2,$3,$4::text::\"UserRole\",true,$5,$5) \
         RETURNING id, email, role::text AS role, created_at",
    )
    .bind(&id)
    .bind(&email)
    .bind(&hash)
    .bind(&dto.role)
    .bind(now)
    .fetch_one(&state.db)
    .await?;

    audit(
        &state,
        Some(&created.id),
        "USER_REGISTERED",
        "User",
        &created.id,
        json!({ "email": created.email, "role": created.role }),
    )
    .await;

    Ok(ok(&uri.to_string(), created))
}

#[derive(sqlx::FromRow, serde::Serialize)]
struct UserCreated {
    id: String,
    email: String,
    role: String,
    created_at: NaiveDateTime,
}

async fn change_password(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<ChangePasswordDto>,
) -> Result<Json<Value>, AppError> {
    if dto.old_password.is_empty() || dto.new_password.len() < 6 {
        return Err(AppError::bad_request(
            "Mat khau moi phai co it nhat 6 ky tu",
        ));
    }
    let row: Option<(Option<String>,)> =
        sqlx::query_as("SELECT password_hash FROM users WHERE id = $1")
            .bind(&user.id)
            .fetch_optional(&state.db)
            .await?;
    let Some((hash,)) = row else {
        return Err(AppError::bad_request("Nguoi dung khong ton tai"));
    };
    if !password::verify(&dto.old_password, &hash.unwrap_or_default())? {
        // 400 (không phải 401) để FE không redirect /login — giống controller gốc.
        return Err(AppError::bad_request("Mat khau cu khong dung"));
    }
    let new_hash = password::hash(&dto.new_password)?;
    sqlx::query("UPDATE users SET password_hash = $1, updated_at = $2 WHERE id = $3")
        .bind(&new_hash)
        .bind(Utc::now().naive_utc())
        .bind(&user.id)
        .execute(&state.db)
        .await?;
    audit(
        &state,
        Some(&user.id),
        "PASSWORD_CHANGED",
        "User",
        &user.id,
        json!({ "email": user.email }),
    )
    .await;
    Ok(ok(
        &uri.to_string(),
        json!({ "message": "Doi mat khau thanh cong" }),
    ))
}

async fn forgot_password(
    State(state): State<AppState>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<ForgotPasswordDto>,
) -> Result<Json<Value>, AppError> {
    let message = "Neu email ton tai, ban se nhan duoc lien ket dat lai mat khau.";
    if let Some(user) = find_user_by_email(&state, dto.email.trim()).await? {
        let token = format!(
            "{}{}",
            uuid::Uuid::new_v4().simple(),
            uuid::Uuid::new_v4().simple()
        );
        let expires = Utc::now().naive_utc() + chrono::TimeDelta::hours(1);
        let _ = sqlx::query(
            "UPDATE users SET reset_password_token = $1, reset_password_expires = $2 WHERE id = $3",
        )
        .bind(&token)
        .bind(expires)
        .bind(&user.id)
        .execute(&state.db)
        .await;
        // Mailer: port ở module mailer (R3) — hiện log để không chặn flow.
        println!(
            "[MAIL-STUB] reset link: {}/reset-password?token={}",
            state.config.frontend_url, token
        );
    }
    Ok(ok(&uri.to_string(), json!({ "message": message })))
}

async fn reset_password(
    State(state): State<AppState>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<ResetPasswordDto>,
) -> Result<Json<Value>, AppError> {
    if dto.new_password.len() < 6 {
        return Err(AppError::bad_request(
            "Mat khau moi phai co it nhat 6 ky tu",
        ));
    }
    let row: Option<(String, String)> = sqlx::query_as(
        "SELECT id, email FROM users \
         WHERE reset_password_token = $1 AND reset_password_expires > $2",
    )
    .bind(&dto.token)
    .bind(Utc::now().naive_utc())
    .fetch_optional(&state.db)
    .await?;
    let Some((id, email)) = row else {
        return Err(AppError::bad_request(
            "Token dat lai mat khau khong hop le hoac da het han",
        ));
    };
    let hash = password::hash(&dto.new_password)?;
    sqlx::query(
        "UPDATE users SET password_hash = $1, reset_password_token = NULL, \
         reset_password_expires = NULL, updated_at = $2 WHERE id = $3",
    )
    .bind(&hash)
    .bind(Utc::now().naive_utc())
    .bind(&id)
    .execute(&state.db)
    .await?;
    audit(
        &state,
        Some(&id),
        "PASSWORD_CHANGED",
        "User",
        &id,
        json!({ "email": email, "method": "reset" }),
    )
    .await;
    Ok(ok(
        &uri.to_string(),
        json!({ "message": "Dat lai mat khau thanh cong" }),
    ))
}

async fn list_users(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN"])?;
    let rows: Vec<UserCreated> = sqlx::query_as(
        "SELECT id, email, role::text AS role, created_at FROM users ORDER BY created_at DESC",
    )
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}

#[derive(sqlx::FromRow, serde::Serialize)]
struct CandidateAdminRow {
    id: String,
    email: String,
    full_name: Option<String>,
    avatar_url: Option<String>,
    google_id: Option<String>,
    created_at: NaiveDateTime,
}

async fn list_candidates(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN"])?;
    let rows: Vec<CandidateAdminRow> = sqlx::query_as(
        "SELECT id, email, full_name, avatar_url, google_id, created_at \
         FROM candidates ORDER BY created_at DESC",
    )
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}

async fn update_user_role(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    axum::extract::Path(id): axum::extract::Path<String>,
    Json(body): Json<Value>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN"])?;
    let role = body
        .get("role")
        .and_then(|v| v.as_str())
        .unwrap_or_default();
    let allowed = ["ADMIN", "HR", "INTERVIEWER", "EMPLOYEE"];
    if !allowed.contains(&role) {
        return Err(AppError::bad_request(format!(
            "Invalid role: {role}. Must be one of: {}",
            allowed.join(", ")
        )));
    }
    let row: Option<UserCreated> = sqlx::query_as(
        "UPDATE users SET role = $1::text::\"UserRole\", updated_at = $2 WHERE id = $3 \
         RETURNING id, email, role::text AS role, created_at",
    )
    .bind(role)
    .bind(Utc::now().naive_utc())
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    let Some(row) = row else {
        return Err(AppError::not_found("Nguoi dung khong ton tai"));
    };
    Ok(ok(&uri.to_string(), row))
}

async fn delete_user(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    axum::extract::Path(id): axum::extract::Path<String>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN"])?;
    let row: Option<(String,)> = sqlx::query_as("DELETE FROM users WHERE id = $1 RETURNING id")
        .bind(&id)
        .fetch_optional(&state.db)
        .await?;
    let Some((deleted_id,)) = row else {
        return Err(AppError::not_found("Nguoi dung khong ton tai"));
    };
    Ok(ok(
        &uri.to_string(),
        json!({ "id": deleted_id, "deleted": true }),
    ))
}

/// Verify email ứng viên — logic chung cho `/auth/verify` (redirect) và
/// `/auth/verify-email` (JSON). Trả JWT role CANDIDATE.
async fn verify_candidate_email(
    state: &AppState,
    token: &str,
) -> Result<(String, String, String), AppError> {
    let row: Option<(String, String, Option<NaiveDateTime>)> = sqlx::query_as(
        "SELECT id, email, email_verification_expires FROM candidates \
         WHERE email_verification_token = $1",
    )
    .bind(token)
    .fetch_optional(&state.db)
    .await?;
    let Some((id, email, expires)) = row else {
        return Err(AppError::bad_request("Ma xac thuc khong hop le"));
    };
    if let Some(exp) = expires {
        if exp < Utc::now().naive_utc() {
            return Err(AppError::bad_request("Ma xac thuc da het han"));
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
    let token = jwt::encode(
        &id,
        &email,
        "CANDIDATE",
        &state.config.jwt_secret,
        state.config.jwt_expires_in,
    )
    .map_err(|e| AppError::internal(e.to_string()))?;
    Ok((id, email, token))
}

async fn verify_redirect(
    State(state): State<AppState>,
    Query(q): Query<HashMap<String, String>>,
) -> Response {
    let token = q.get("token").cloned().unwrap_or_default();
    match verify_candidate_email(&state, &token).await {
        Ok((_, _, jwt)) => redirect(format!(
            "{}/auth/callback?token={}&verified=true",
            state.config.frontend_url, jwt
        )),
        Err(err) => redirect(format!(
            "{}/login?error=verification_failed&message={}",
            state.config.frontend_url,
            urlencode(&err.message)
        )),
    }
}

async fn verify_json(
    State(state): State<AppState>,
    OriginalUri(uri): OriginalUri,
    Query(q): Query<HashMap<String, String>>,
) -> Result<Json<Value>, AppError> {
    let token = q.get("token").cloned().unwrap_or_default();
    match verify_candidate_email(&state, &token).await {
        Ok(_) => Ok(ok(
            &uri.to_string(),
            json!({ "success": true, "message": "Xac thuc email thanh cong!" }),
        )),
        Err(err) => Err(AppError::bad_request(err.message)),
    }
}

fn urlencode(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                (b as char).to_string()
            }
            b' ' => "%20".to_string(),
            _ => format!("%{b:02X}"),
        })
        .collect()
}

fn oauth_configured(state: &AppState) -> bool {
    state.config.google_client_id.is_some() && state.config.google_client_secret.is_some()
}

async fn google_redirect(State(state): State<AppState>) -> Response {
    if !oauth_configured(&state) {
        return AppError {
            status: StatusCode::SERVICE_UNAVAILABLE,
            message: "Google OAuth chua duoc cau hinh (thieu GOOGLE_CLIENT_ID/SECRET)".into(),
        }
        .into_response();
    }
    let client_id = state.config.google_client_id.clone().unwrap_or_default();
    let redirect_uri = urlencode(&state.config.google_callback_url);
    let url = format!(
        "https://accounts.google.com/o/oauth2/v2/auth?client_id={client_id}&redirect_uri={redirect_uri}&response_type=code&scope=openid%20email%20profile&access_type=online&prompt=select_account"
    );
    redirect(url)
}

async fn google_callback(
    State(state): State<AppState>,
    Query(q): Query<HashMap<String, String>>,
) -> Response {
    if let Some(err) = q.get("error") {
        return redirect(format!(
            "{}/login?error=google&message={}",
            state.config.frontend_url,
            urlencode(err)
        ));
    }
    let Some(code) = q.get("code").cloned() else {
        return redirect(format!(
            "{}/login?error=google&message=missing_code",
            state.config.frontend_url
        ));
    };
    if !oauth_configured(&state) {
        return redirect(format!(
            "{}/login?error=google&message=oauth_not_configured",
            state.config.frontend_url
        ));
    }

    let client = reqwest::Client::new();
    let token_res = client
        .post("https://oauth2.googleapis.com/token")
        .form(&[
            (
                "client_id",
                state.config.google_client_id.clone().unwrap_or_default(),
            ),
            (
                "client_secret",
                state
                    .config
                    .google_client_secret
                    .clone()
                    .unwrap_or_default(),
            ),
            ("code", code),
            ("grant_type", "authorization_code".to_string()),
            ("redirect_uri", state.config.google_callback_url.clone()),
        ])
        .send()
        .await
        .and_then(|r| r.error_for_status());
    let token_json: Value = match token_res {
        Ok(r) => match r.json().await {
            Ok(v) => v,
            Err(_) => return redirect(login_error(&state, "token_parse_failed")),
        },
        Err(_) => return redirect(login_error(&state, "token_exchange_failed")),
    };
    let access_token = token_json
        .get("access_token")
        .and_then(|v| v.as_str())
        .unwrap_or_default()
        .to_string();

    let userinfo: Value = match client
        .get("https://www.googleapis.com/oauth2/v2/userinfo")
        .bearer_auth(&access_token)
        .send()
        .await
        .and_then(|r| r.error_for_status())
    {
        Ok(r) => match r.json().await {
            Ok(v) => v,
            Err(_) => return redirect(login_error(&state, "userinfo_parse_failed")),
        },
        Err(_) => return redirect(login_error(&state, "userinfo_failed")),
    };

    let email = userinfo
        .get("email")
        .and_then(|v| v.as_str())
        .unwrap_or_default()
        .to_string();
    if email.is_empty() {
        return redirect(login_error(&state, "missing_email"));
    }
    let google_id = userinfo
        .get("id")
        .and_then(|v| v.as_str())
        .unwrap_or_default()
        .to_string();
    let name = userinfo
        .get("name")
        .and_then(|v| v.as_str())
        .unwrap_or("Ung vien")
        .to_string();
    let picture = userinfo
        .get("picture")
        .and_then(|v| v.as_str())
        .map(|s| s.to_string());

    let id = uuid::Uuid::new_v4().to_string();
    let now = Utc::now().naive_utc();
    let row: Result<(String, String, bool), sqlx::Error> = sqlx::query_as(
        "INSERT INTO candidates (id, full_name, phone, email, google_id, avatar_url, skills, source, is_blacklisted, is_email_verified, created_at, updated_at) \
         VALUES ($1,$2,'',$3,$4,$5,'[]'::jsonb,'DIRECT'::\"CandidateSource\",false,false,$6,$6) \
         ON CONFLICT (email) DO UPDATE SET google_id = EXCLUDED.google_id, \
            avatar_url = EXCLUDED.avatar_url, \
            full_name = COALESCE(NULLIF(EXCLUDED.full_name,''), candidates.full_name), \
            updated_at = EXCLUDED.updated_at \
         RETURNING id, email, is_email_verified",
    )
    .bind(&id)
    .bind(&name)
    .bind(&email)
    .bind(&google_id)
    .bind(&picture)
    .bind(now)
    .fetch_one(&state.db)
    .await;

    let (candidate_id, candidate_email, is_verified) = match row {
        Ok(r) => r,
        Err(e) => {
            println!("[AUTH] google upsert candidate failed: {e}");
            return redirect(login_error(&state, "candidate_upsert_failed"));
        }
    };

    let is_new = candidate_id == id; // id mới chỉ dùng khi INSERT (ON CONFLICT trả id cũ)
    audit(
        &state,
        None,
        "SOCIAL_LOGIN_SUCCESS",
        "Candidate",
        &candidate_id,
        json!({ "email": candidate_email, "provider": "google" }),
    )
    .await;

    let token = match jwt::encode(
        &candidate_id,
        &candidate_email,
        "CANDIDATE",
        &state.config.jwt_secret,
        state.config.jwt_expires_in,
    ) {
        Ok(t) => t,
        Err(_) => return redirect(login_error(&state, "jwt_failed")),
    };

    if is_new {
        return redirect(format!(
            "{}/auth/verify-pending?email={}",
            state.config.frontend_url,
            urlencode(&candidate_email)
        ));
    }
    if !is_verified {
        return redirect(format!(
            "{}/auth/verify-pending?email={}&resend=true",
            state.config.frontend_url,
            urlencode(&candidate_email)
        ));
    }
    redirect(format!(
        "{}/auth/callback?token={}&isCandidate=true",
        state.config.frontend_url, token
    ))
}

fn login_error(state: &AppState, code: &str) -> String {
    format!(
        "{}/login?error=google&message={}",
        state.config.frontend_url, code
    )
}

/// Giữ `iso_z` được dùng trong module khác nếu cần (tránh unused import).
#[allow(dead_code)]
fn _iso() -> String {
    iso_z()
}
