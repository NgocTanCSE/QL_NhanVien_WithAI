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

//! Users module — 4 endpoint (port users.controller.ts + users.service.ts).
use axum::extract::{OriginalUri, Path, Query, State};
use axum::routing::get;
use axum::{Json, Router};
use chrono::{NaiveDateTime, Utc};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::password;
use crate::auth::roles::require_role;
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/users", get(list).post(create))
        .route("/users/{id}", axum::routing::put(update).delete(remove))
}

#[derive(sqlx::FromRow, serde::Serialize)]
struct UserRow {
    id: String,
    email: String,
    role: String,
    full_name: Option<String>,
    is_active: bool,
    created_at: NaiveDateTime,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CreateUserDto {
    email: String,
    #[serde(default)]
    password: Option<String>,
    role: String,
    #[serde(default)]
    full_name: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct UpdateUserDto {
    #[serde(default)]
    role: Option<String>,
    #[serde(default)]
    is_active: Option<bool>,
    #[serde(default)]
    full_name: Option<String>,
    #[serde(default)]
    password: Option<String>,
}

const ROLES: [&str; 4] = ["ADMIN", "HR", "INTERVIEWER", "EMPLOYEE"];

async fn list(
    State(state): State<AppState>,
    user: AuthUser,
    Query(q): Query<std::collections::HashMap<String, String>>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let page: i64 = q
        .get("page")
        .and_then(|v| v.parse().ok())
        .unwrap_or(1)
        .max(1);
    let limit: i64 = q
        .get("limit")
        .and_then(|v| v.parse().ok())
        .unwrap_or(20)
        .clamp(1, 100);
    let rows: Vec<UserRow> = sqlx::query_as(
        "SELECT id, email, role::text AS role, full_name, is_active, created_at \
         FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2",
    )
    .bind(limit)
    .bind((page - 1) * limit)
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}

async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<CreateUserDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN"])?;
    if !ROLES.contains(&dto.role.as_str()) {
        return Err(AppError::bad_request(format!(
            "Role must be one of: {}",
            ROLES.join(", ")
        )));
    }
    let email = dto.email.trim().to_lowercase();
    if email.is_empty() {
        return Err(AppError::bad_request("Email khong hop le"));
    }
    let hash = password::hash(dto.password.as_deref().unwrap_or("Welcome@123"))?;
    let id = uuid::Uuid::new_v4().to_string();
    let row: Option<UserRow> = sqlx::query_as(
        "INSERT INTO users (id, email, password_hash, role, full_name, is_active, created_at, updated_at) \
         VALUES ($1,$2,$3,$4::text::\"UserRole\",$5,true,$6,$6) \
         RETURNING id, email, role::text AS role, full_name, is_active, created_at",
    )
    .bind(&id)
    .bind(&email)
    .bind(&hash)
    .bind(&dto.role)
    .bind(&dto.full_name)
    .bind(Utc::now().naive_utc())
    .fetch_optional(&state.db)
    .await?;
    row.map(|r| ok(&uri.to_string(), r))
        .ok_or_else(|| AppError::internal("Khong tao duoc user"))
}

async fn update(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<UpdateUserDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN"])?;
    if let Some(role) = &dto.role {
        if !ROLES.contains(&role.as_str()) {
            return Err(AppError::bad_request(format!(
                "Invalid role: {role}. Must be one of: {}",
                ROLES.join(", ")
            )));
        }
    }
    let hash = match dto.password.as_deref() {
        Some(p) if !p.is_empty() => Some(password::hash(p)?),
        _ => None,
    };
    let row: Option<UserRow> = sqlx::query_as(
        "UPDATE users SET role = COALESCE($1::text::\"UserRole\", role), \
         is_active = COALESCE($2, is_active), full_name = COALESCE($3, full_name), \
         password_hash = COALESCE($4, password_hash), updated_at = $5 \
         WHERE id = $6 \
         RETURNING id, email, role::text AS role, full_name, is_active, created_at",
    )
    .bind(&dto.role)
    .bind(dto.is_active)
    .bind(&dto.full_name)
    .bind(&hash)
    .bind(Utc::now().naive_utc())
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    row.map(|r| ok(&uri.to_string(), r))
        .ok_or_else(|| AppError::not_found("Nguoi dung khong ton tai"))
}

async fn remove(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN"])?;
    let row: Option<(String,)> = sqlx::query_as("DELETE FROM users WHERE id = $1 RETURNING id")
        .bind(&id)
        .fetch_optional(&state.db)
        .await?;
    match row {
        Some((deleted,)) => Ok(ok(
            &uri.to_string(),
            json!({ "id": deleted, "deleted": true }),
        )),
        None => Err(AppError::not_found("Nguoi dung khong ton tai")),
    }
}
