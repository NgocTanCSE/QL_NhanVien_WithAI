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

//! Audit module — GET /audit/logs (ADMIN).
use axum::extract::{OriginalUri, Query, State};
use axum::routing::get;
use axum::{Json, Router};
use serde_json::Value;

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::db::models::AuditLog;
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new().route("/audit/logs", get(list))
}

async fn list(
    State(state): State<AppState>,
    user: AuthUser,
    Query(q): Query<std::collections::HashMap<String, String>>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN"])?;
    let page: i64 = q
        .get("page")
        .and_then(|v| v.parse().ok())
        .unwrap_or(1)
        .max(1);
    let limit: i64 = q
        .get("limit")
        .and_then(|v| v.parse().ok())
        .unwrap_or(50)
        .clamp(1, 200);
    let rows: Vec<AuditLog> = sqlx::query_as(
        "SELECT id, user_id, action, entity, entity_id, details, created_at \
         FROM audit_logs ORDER BY created_at DESC LIMIT $1 OFFSET $2",
    )
    .bind(limit)
    .bind((page - 1) * limit)
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}
