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

//! Leaves module — 5 endpoint (port leaves.controller.ts + service).
use axum::extract::{OriginalUri, Path, Query, State};
use axum::routing::get;
use axum::{Json, Router};
use chrono::{NaiveDate, NaiveDateTime, Utc};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::db::models::LeaveRequest;
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/leaves/my-leaves", get(my_leaves))
        .route("/leaves/balance", get(balance))
        .route("/leaves", axum::routing::post(create))
        .route("/leaves/all", get(all))
        .route("/leaves/{id}/status", axum::routing::put(update_status))
}

fn parse_date(v: &str) -> Result<NaiveDateTime, AppError> {
    NaiveDate::parse_from_str(v, "%Y-%m-%d")
        .ok()
        .and_then(|d| d.and_hms_opt(0, 0, 0))
        .ok_or_else(|| AppError::bad_request("Ngay khong hop le (yyyy-mm-dd)"))
}

async fn my_leaves(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let rows: Vec<LeaveRequest> = sqlx::query_as(
        "SELECT id, user_id, start_date, end_date, reason, type::text AS type, \
         status::text AS status, approved_by_id, created_at, updated_at \
         FROM leave_requests WHERE user_id = $1 ORDER BY created_at DESC",
    )
    .bind(&user.id)
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}

async fn balance(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let rows: Vec<LeaveRequest> = sqlx::query_as(
        "SELECT id, user_id, start_date, end_date, reason, type::text AS type, \
         status::text AS status, approved_by_id, created_at, updated_at \
         FROM leave_requests WHERE user_id = $1 AND status::text = 'APPROVED' AND type::text = 'ANNUAL'",
    )
    .bind(&user.id)
    .fetch_all(&state.db)
    .await?;
    let mut used = 0i64;
    for l in rows {
        let diff = (l.end_date.date() - l.start_date.date()).num_days() + 1;
        used += diff.max(0);
    }
    let total = 12i64;
    Ok(ok(
        &uri.to_string(),
        json!({ "total": total, "used": used, "remaining": (total - used).max(0) }),
    ))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CreateLeaveDto {
    start_date: String,
    end_date: String,
    reason: String,
    #[serde(default)]
    r#type: Option<String>,
}

async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<CreateLeaveDto>,
) -> Result<Json<Value>, AppError> {
    let start = parse_date(&dto.start_date)?;
    let end = parse_date(&dto.end_date)?;
    if start > end {
        return Err(AppError::bad_request(
            "Ngay ket thuc phai lon hon hoac bang ngay bat dau",
        ));
    }
    let leave_type = dto.r#type.clone().unwrap_or_else(|| "ANNUAL".to_string());
    let row: LeaveRequest = sqlx::query_as(
        "INSERT INTO leave_requests (id, user_id, start_date, end_date, reason, type, status, created_at, updated_at) \
         VALUES ($1,$2,$3,$4,$5,$6::text::\"LeaveType\",'PENDING'::\"LeaveStatus\",$7,$7) \
         RETURNING id, user_id, start_date, end_date, reason, type::text AS type, \
         status::text AS status, approved_by_id, created_at, updated_at",
    )
    .bind(uuid::Uuid::new_v4().to_string())
    .bind(&user.id)
    .bind(start)
    .bind(end)
    .bind(&dto.reason)
    .bind(&leave_type)
    .bind(Utc::now().naive_utc())
    .fetch_one(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), row))
}

#[derive(sqlx::FromRow, serde::Serialize)]
struct LeaveAdminRow {
    id: String,
    user_id: String,
    start_date: NaiveDateTime,
    end_date: NaiveDateTime,
    reason: String,
    r#type: String,
    status: String,
    created_at: NaiveDateTime,
    email: Option<String>,
    full_name: Option<String>,
}

async fn all(
    State(state): State<AppState>,
    user: AuthUser,
    Query(q): Query<std::collections::HashMap<String, String>>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let status = q.get("status").cloned().filter(|s| !s.is_empty());
    let rows: Vec<LeaveAdminRow> = sqlx::query_as(
        "SELECT l.id, l.user_id, l.start_date, l.end_date, l.reason, l.type::text AS type, \
         l.status::text AS status, l.created_at, u.email, u.full_name \
         FROM leave_requests l LEFT JOIN users u ON u.id = l.user_id \
         WHERE ($1::text IS NULL OR l.status::text = $1) \
         ORDER BY l.created_at DESC LIMIT 100",
    )
    .bind(&status)
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}

#[derive(Deserialize)]
struct UpdateLeaveStatusDto {
    status: String,
}

async fn update_status(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<UpdateLeaveStatusDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    if !["PENDING", "APPROVED", "REJECTED"].contains(&dto.status.as_str()) {
        return Err(AppError::bad_request("Trang thai khong hop le"));
    }
    let row: Option<LeaveRequest> = sqlx::query_as(
        "UPDATE leave_requests SET status = $1::text::\"LeaveStatus\", approved_by_id = $2, updated_at = $3 \
         WHERE id = $4 \
         RETURNING id, user_id, start_date, end_date, reason, type::text AS type, \
         status::text AS status, approved_by_id, created_at, updated_at",
    )
    .bind(&dto.status)
    .bind(&user.id)
    .bind(Utc::now().naive_utc())
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    row.map(|l| ok(&uri.to_string(), l))
        .ok_or_else(|| AppError::not_found("Yeu cau khong ton tai"))
}
