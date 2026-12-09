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

//! Reports module — 4 endpoint (port reports.controller.ts + service).
use axum::extract::{OriginalUri, Query, State};
use axum::routing::get;
use axum::{Json, Router};
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/reports/dashboard", get(dashboard))
        .route("/reports/funnel", get(funnel))
        .route("/reports/sources", get(sources))
        .route("/reports/system-stats", get(system_stats))
}

async fn count(state: &AppState, sql: &'static str) -> i64 {
    sqlx::query_scalar::<_, i64>(sql)
        .fetch_one(&state.db)
        .await
        .unwrap_or(0)
}

async fn dashboard(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let total_jobs = count(
        &state,
        "SELECT count(*) FROM job_postings WHERE status::text = 'OPEN'",
    )
    .await;
    let total_candidates = count(&state, "SELECT count(*) FROM candidates").await;
    let total_applications = count(&state, "SELECT count(*) FROM applications").await;
    let pending_interviews = count(
        &state,
        "SELECT count(*) FROM interviews WHERE status::text = 'SCHEDULED' AND scheduled_at >= now()",
    ).await;
    let total_users = count(&state, "SELECT count(*) FROM users").await;

    let sources: Vec<(String, i64)> = sqlx::query_as(
        "SELECT source::text, count(*) FROM candidates GROUP BY source::text ORDER BY count(*) DESC",
    )
    .fetch_all(&state.db)
    .await
    .unwrap_or_default();
    let statuses: Vec<(String, i64)> = sqlx::query_as(
        "SELECT status::text, count(*) FROM applications GROUP BY status::text ORDER BY count(*) DESC",
    )
    .fetch_all(&state.db)
    .await
    .unwrap_or_default();

    Ok(ok(
        &uri.to_string(),
        json!({
            "totalJobs": total_jobs,
            "totalCandidates": total_candidates,
            "totalApplications": total_applications,
            "pendingInterviews": pending_interviews,
            "totalUsers": total_users,
            "sourceDist": sources.into_iter().map(|(name, value)| json!({"name": name, "value": value})).collect::<Vec<_>>(),
            "statusDist": statuses.into_iter().map(|(name, value)| json!({"name": name, "value": value})).collect::<Vec<_>>(),
            "trendData": [],
        }),
    ))
}

#[derive(sqlx::FromRow, serde::Serialize)]
struct FunnelRow {
    job_id: String,
    job_title: String,
    new_count: i64,
    screening_count: i64,
    interview_count: i64,
    offer_count: i64,
    hired_count: i64,
    rejected_count: i64,
    total: i64,
}

async fn funnel(
    State(state): State<AppState>,
    user: AuthUser,
    Query(q): Query<std::collections::HashMap<String, String>>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let job_id = q.get("jobId").cloned().filter(|s| !s.is_empty());
    let rows: Vec<FunnelRow> = sqlx::query_as(
        "SELECT jp.id AS job_id, jp.title AS job_title, \
         count(*) FILTER (WHERE a.status::text = 'NEW') AS new_count, \
         count(*) FILTER (WHERE a.status::text IN ('SCREENING','REVIEWING')) AS screening_count, \
         count(*) FILTER (WHERE a.status::text = 'INTERVIEW') AS interview_count, \
         count(*) FILTER (WHERE a.status::text = 'OFFER') AS offer_count, \
         count(*) FILTER (WHERE a.status::text = 'HIRED') AS hired_count, \
         count(*) FILTER (WHERE a.status::text = 'REJECTED') AS rejected_count, \
         count(a.id) AS total \
         FROM job_postings jp LEFT JOIN applications a ON a.job_id = jp.id \
         WHERE ($1::text IS NULL OR jp.id = $1) \
         GROUP BY jp.id, jp.title ORDER BY jp.created_at DESC",
    )
    .bind(&job_id)
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}

async fn sources(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let rows: Vec<(String, i64)> = sqlx::query_as(
        "SELECT source::text, count(*) FROM candidates GROUP BY source::text ORDER BY count(*) DESC",
    )
    .fetch_all(&state.db)
    .await?;
    let data: Vec<Value> = rows
        .into_iter()
        .map(|(source, count)| json!({ "source": source, "count": count }))
        .collect();
    Ok(ok(&uri.to_string(), data))
}

async fn system_stats(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN"])?;
    let roles: Vec<(String, i64)> =
        sqlx::query_as("SELECT role::text, count(*) FROM users GROUP BY role::text")
            .fetch_all(&state.db)
            .await
            .unwrap_or_default();
    let rss_mb = std::fs::read_to_string("/proc/self/statm")
        .ok()
        .and_then(|s| {
            s.split_whitespace()
                .nth(1)
                .and_then(|v| v.parse::<u64>().ok())
        })
        .map(|pages| pages * 4096 / 1024 / 1024)
        .unwrap_or(0);
    Ok(ok(
        &uri.to_string(),
        json!({
            "roleDistribution": roles.into_iter().map(|(name, value)| json!({"name": name, "value": value})).collect::<Vec<_>>(),
            "totalJobs": count(&state, "SELECT count(*) FROM job_postings").await,
            "totalApplications": count(&state, "SELECT count(*) FROM applications").await,
            "totalCandidates": count(&state, "SELECT count(*) FROM candidates").await,
            "memory": { "rss": format!("{rss_mb}MB") },
            "uptimeSeconds": state.started.elapsed().as_secs(),
        }),
    ))
}
