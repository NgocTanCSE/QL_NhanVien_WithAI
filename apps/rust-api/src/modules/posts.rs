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

//! Posts module — 5 endpoint (port posts.controller.ts + service).
use axum::extract::{OriginalUri, Path, Query, State};
use axum::routing::get;
use axum::{Json, Router};
use chrono::Utc;
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::db::models::Post;
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/posts", get(list).post(create))
        .route("/posts/{id}", get(one).put(update).delete(remove))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CreatePostDto {
    title: String,
    content: String,
    #[serde(default)]
    excerpt: Option<String>,
    #[serde(default)]
    category: Option<String>,
    #[serde(default)]
    status: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct UpdatePostDto {
    #[serde(default)]
    title: Option<String>,
    #[serde(default)]
    content: Option<String>,
    #[serde(default)]
    excerpt: Option<String>,
    #[serde(default)]
    category: Option<String>,
    #[serde(default)]
    status: Option<String>,
}

async fn list(
    State(state): State<AppState>,
    Query(q): Query<std::collections::HashMap<String, String>>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let status = q
        .get("status")
        .cloned()
        .unwrap_or_else(|| "PUBLISHED".to_string());
    let all = status.is_empty() || status == "ALL";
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
    let rows: Vec<Post> = sqlx::query_as(
        "SELECT id, title, content, excerpt, category, status::text AS status, author_id, \
         published_at, created_at, updated_at FROM posts \
         WHERE ($1::text IS NULL OR status::text = $1) \
         ORDER BY created_at DESC LIMIT $2 OFFSET $3",
    )
    .bind(if all { None } else { Some(status.as_str()) })
    .bind(limit)
    .bind((page - 1) * limit)
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}

async fn one(
    State(state): State<AppState>,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let row: Option<Post> = sqlx::query_as(
        "SELECT id, title, content, excerpt, category, status::text AS status, author_id, \
         published_at, created_at, updated_at FROM posts WHERE id = $1",
    )
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    row.map(|p| ok(&uri.to_string(), p))
        .ok_or_else(|| AppError::not_found("Bai dang khong ton tai"))
}

async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<CreatePostDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let status = dto.status.clone().unwrap_or_else(|| "DRAFT".to_string());
    let now = Utc::now().naive_utc();
    let row: Post = sqlx::query_as(
        "INSERT INTO posts (id, title, content, excerpt, category, status, author_id, published_at, created_at, updated_at) \
         VALUES ($1,$2,$3,$4,$5,$6::text::\"PostStatus\",$7,$8,$9,$9) \
         RETURNING id, title, content, excerpt, category, status::text AS status, author_id, \
         published_at, created_at, updated_at",
    )
    .bind(uuid::Uuid::new_v4().to_string())
    .bind(&dto.title)
    .bind(&dto.content)
    .bind(&dto.excerpt)
    .bind(dto.category.clone().unwrap_or_else(|| "announcement".to_string()))
    .bind(&status)
    .bind(&user.id)
    .bind(if status == "PUBLISHED" { Some(now) } else { None })
    .bind(now)
    .fetch_one(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), row))
}

async fn update(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<UpdatePostDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let published = dto.status.as_deref() == Some("PUBLISHED");
    let row: Option<Post> = sqlx::query_as(
        "UPDATE posts SET title = COALESCE($1, title), content = COALESCE($2, content), \
         excerpt = COALESCE($3, excerpt), category = COALESCE($4, category), \
         status = COALESCE($5::text::\"PostStatus\", status), \
         published_at = CASE WHEN $6 AND published_at IS NULL THEN $7 ELSE published_at END, \
         updated_at = $7 WHERE id = $8 \
         RETURNING id, title, content, excerpt, category, status::text AS status, author_id, \
         published_at, created_at, updated_at",
    )
    .bind(&dto.title)
    .bind(&dto.content)
    .bind(&dto.excerpt)
    .bind(&dto.category)
    .bind(&dto.status)
    .bind(published)
    .bind(Utc::now().naive_utc())
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    row.map(|p| ok(&uri.to_string(), p))
        .ok_or_else(|| AppError::not_found("Bai dang khong ton tai"))
}

async fn remove(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN"])?;
    let row: Option<(String,)> = sqlx::query_as("DELETE FROM posts WHERE id = $1 RETURNING id")
        .bind(&id)
        .fetch_optional(&state.db)
        .await?;
    match row {
        Some((deleted,)) => Ok(ok(
            &uri.to_string(),
            json!({ "id": deleted, "deleted": true }),
        )),
        None => Err(AppError::not_found("Bai dang khong ton tai")),
    }
}
