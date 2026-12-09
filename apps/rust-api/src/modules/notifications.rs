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

//! Notifications module — 7 endpoint (port notifications.controller.ts + service).
use axum::extract::{OriginalUri, Path, State};
use axum::routing::{delete, get, put};
use axum::{Json, Router};
use chrono::Utc;
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::db::models::{Notification, NotificationPreference};
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/notifications", get(list))
        .route("/notifications/unread-count", get(unread_count))
        .route("/notifications/mark-all-read", put(mark_all_read))
        .route(
            "/notifications/preferences",
            get(get_prefs).put(update_prefs),
        )
        .route("/notifications/{id}/read", put(mark_read))
        .route("/notifications/{id}", delete(remove))
}

async fn list(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let rows: Vec<Notification> = sqlx::query_as(
        "SELECT id, user_id, title, message, is_read, link, created_at \
         FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100",
    )
    .bind(&user.id)
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}

async fn unread_count(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let (count,): (i64,) =
        sqlx::query_as("SELECT count(*) FROM notifications WHERE user_id = $1 AND is_read = false")
            .bind(&user.id)
            .fetch_one(&state.db)
            .await?;
    Ok(ok(&uri.to_string(), json!({ "count": count })))
}

async fn mark_all_read(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    sqlx::query("UPDATE notifications SET is_read = true WHERE user_id = $1")
        .bind(&user.id)
        .execute(&state.db)
        .await?;
    Ok(ok(&uri.to_string(), json!({ "success": true })))
}

async fn mark_read(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let row: Option<Notification> = sqlx::query_as(
        "UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2 \
         RETURNING id, user_id, title, message, is_read, link, created_at",
    )
    .bind(&id)
    .bind(&user.id)
    .fetch_optional(&state.db)
    .await?;
    row.map(|n| ok(&uri.to_string(), n))
        .ok_or_else(|| AppError::not_found("Thong bao khong ton tai"))
}

async fn remove(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let row: Option<(String,)> =
        sqlx::query_as("DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING id")
            .bind(&id)
            .bind(&user.id)
            .fetch_optional(&state.db)
            .await?;
    match row {
        Some((deleted,)) => Ok(ok(
            &uri.to_string(),
            json!({ "id": deleted, "deleted": true }),
        )),
        None => Err(AppError::not_found("Thong bao khong ton tai")),
    }
}

async fn get_prefs(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let row: Option<NotificationPreference> = sqlx::query_as(
        "SELECT id, user_id, email_enabled, push_enabled, created_at, updated_at \
         FROM notification_preferences WHERE user_id = $1",
    )
    .bind(&user.id)
    .fetch_optional(&state.db)
    .await?;
    match row {
        Some(p) => Ok(ok(&uri.to_string(), p)),
        None => {
            let now = Utc::now().naive_utc();
            let p: NotificationPreference = sqlx::query_as(
                "INSERT INTO notification_preferences (id, user_id, email_enabled, push_enabled, created_at, updated_at) \
                 VALUES ($1,$2,true,false,$3,$3) \
                 RETURNING id, user_id, email_enabled, push_enabled, created_at, updated_at",
            )
            .bind(uuid::Uuid::new_v4().to_string())
            .bind(&user.id)
            .bind(now)
            .fetch_one(&state.db)
            .await?;
            Ok(ok(&uri.to_string(), p))
        }
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct UpdatePrefsDto {
    #[serde(default)]
    email_enabled: Option<bool>,
    #[serde(default)]
    push_enabled: Option<bool>,
}

async fn update_prefs(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<UpdatePrefsDto>,
) -> Result<Json<Value>, AppError> {
    // Upsert đơn giản: đảm bảo tồn tại rồi update.
    let _ = get_prefs(
        State(state.clone()),
        AuthUser {
            id: user.id.clone(),
            email: user.email.clone(),
            role: user.role.clone(),
        },
        OriginalUri(uri.clone()),
    )
    .await;
    let row: NotificationPreference = sqlx::query_as(
        "UPDATE notification_preferences SET email_enabled = COALESCE($1, email_enabled), \
         push_enabled = COALESCE($2, push_enabled), updated_at = $3 WHERE user_id = $4 \
         RETURNING id, user_id, email_enabled, push_enabled, created_at, updated_at",
    )
    .bind(dto.email_enabled)
    .bind(dto.push_enabled)
    .bind(Utc::now().naive_utc())
    .bind(&user.id)
    .fetch_one(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), row))
}
