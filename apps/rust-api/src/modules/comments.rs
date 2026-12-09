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

//! Comments module — port 3 endpoint từ `apps/backend/src/modules/comments/*`.
//! Giữ nguyên path + envelope + roles theo `docs/rust/api-contract.md`.
//!
//! - DELETE /comments/:id: chỉ xoá comment của chính mình — sai → 404
//!   "You can only delete your own comments" (comments.service.ts remove()).

use axum::extract::{OriginalUri, Path, State};
use axum::routing::{delete, get, post};
use axum::{Json, Router};
use chrono::NaiveDateTime;
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::db::models::{self, Comment};
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/comments", post(create))
        .route("/comments/application/{applicationId}", get(by_application))
        .route("/comments/{id}", delete(remove))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CreateCommentDto {
    application_id: String,
    content: String,
}

/// Comment JOIN users — select user { id, fullName, email, role } như TS service.
#[derive(sqlx::FromRow)]
struct CommentWithUser {
    id: String,
    application_id: String,
    user_id: String,
    content: String,
    created_at: NaiveDateTime,
    user_id_join: String,
    full_name: Option<String>,
    email: String,
    role: String,
}

fn comment_json(c: &Comment, user: Option<(&str, Option<&str>, &str, &str)>) -> Value {
    let mut v = json!({
        "id": c.id,
        "applicationId": c.application_id,
        "userId": c.user_id,
        "content": c.content,
        "createdAt": models::iso(c.created_at),
    });
    if let Some((id, full_name, email, role)) = user {
        v["user"] = json!({
            "id": id,
            "fullName": full_name,
            "email": email,
            "role": role,
        });
    }
    v
}

async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<CreateCommentDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR", "INTERVIEWER"])?;
    if dto.application_id.trim().is_empty() {
        return Err(AppError::bad_request("applicationId should not be empty"));
    }
    if dto.content.trim().is_empty() {
        return Err(AppError::bad_request("content should not be empty"));
    }

    // Kiểm application tồn tại (404 như comments.service.ts create()).
    let application: Option<(String,)> =
        sqlx::query_as("SELECT id FROM applications WHERE id = $1")
            .bind(&dto.application_id)
            .fetch_optional(&state.db)
            .await?;
    if application.is_none() {
        return Err(AppError::not_found("Application not found"));
    }

    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().naive_utc();
    // CTE: INSERT rồi JOIN users lấy {id, fullName, email, role} — RETURNING
    // không được có FROM/JOIN nên gộp qua WITH ... RETURNING.
    let c: CommentWithUser = sqlx::query_as(
        "WITH ins AS ( \
         INSERT INTO comments (id, application_id, user_id, content, created_at) \
         VALUES ($1,$2,$3,$4,$5) \
         RETURNING id, application_id, user_id, content, created_at) \
         SELECT ins.id, ins.application_id, ins.user_id, ins.content, ins.created_at, \
         u.id AS user_id_join, u.full_name, u.email, u.role::text AS role \
         FROM ins JOIN users u ON u.id = ins.user_id",
    )
    .bind(&id)
    .bind(&dto.application_id)
    .bind(&user.id)
    .bind(&dto.content)
    .bind(now)
    .fetch_one(&state.db)
    .await?;

    let comment = Comment {
        id: c.id.clone(),
        application_id: c.application_id.clone(),
        user_id: c.user_id.clone(),
        content: c.content.clone(),
        created_at: c.created_at,
    };
    Ok(ok(
        &uri.to_string(),
        comment_json(
            &comment,
            Some((&c.user_id_join, c.full_name.as_deref(), &c.email, &c.role)),
        ),
    ))
}

async fn by_application(
    State(state): State<AppState>,
    user: AuthUser,
    Path(application_id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR", "INTERVIEWER"])?;
    let rows: Vec<CommentWithUser> = sqlx::query_as(
        "SELECT c.id, c.application_id, c.user_id, c.content, c.created_at, \
         u.id AS user_id_join, u.full_name, u.email, u.role::text AS role \
         FROM comments c JOIN users u ON u.id = c.user_id \
         WHERE c.application_id = $1 ORDER BY c.created_at ASC",
    )
    .bind(&application_id)
    .fetch_all(&state.db)
    .await?;
    let data: Vec<Value> = rows
        .iter()
        .map(|r| {
            let comment = Comment {
                id: r.id.clone(),
                application_id: r.application_id.clone(),
                user_id: r.user_id.clone(),
                content: r.content.clone(),
                created_at: r.created_at,
            };
            comment_json(
                &comment,
                Some((&r.user_id_join, r.full_name.as_deref(), &r.email, &r.role)),
            )
        })
        .collect();
    Ok(ok(&uri.to_string(), data))
}

async fn remove(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR", "INTERVIEWER"])?;
    // Chỉ xoá comment của chính mình (userId khớp), sai → 404.
    let existing: Option<(String, String)> =
        sqlx::query_as("SELECT id, user_id FROM comments WHERE id = $1")
            .bind(&id)
            .fetch_optional(&state.db)
            .await?;
    let Some((_, owner_id)) = existing else {
        return Err(AppError::not_found("Comment not found"));
    };
    if owner_id != user.id {
        return Err(AppError::not_found("You can only delete your own comments"));
    }
    sqlx::query("DELETE FROM comments WHERE id = $1")
        .bind(&id)
        .execute(&state.db)
        .await?;
    Ok(ok(&uri.to_string(), json!({ "success": true })))
}
