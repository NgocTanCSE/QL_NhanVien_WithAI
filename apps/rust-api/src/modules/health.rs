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

//! GET /health + /health/z — port từ `apps/backend/src/modules/health/health.controller.ts`.

use axum::extract::{OriginalUri, State};
use axum::routing::get;
use axum::Json;
use axum::Router;
use serde_json::{json, Value};

use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/health", get(check))
        .route("/health/z", get(live))
}

fn format_uptime(seconds: u64) -> String {
    let days = seconds / 86400;
    let hours = (seconds % 86400) / 3600;
    let minutes = (seconds % 3600) / 60;
    let secs = seconds % 60;
    let mut parts: Vec<String> = Vec::new();
    if days > 0 {
        parts.push(format!("{days}d"));
    }
    if hours > 0 {
        parts.push(format!("{hours}h"));
    }
    if minutes > 0 {
        parts.push(format!("{minutes}m"));
    }
    parts.push(format!("{secs}s"));
    parts.join(" ")
}

async fn check(State(state): State<AppState>, OriginalUri(uri): OriginalUri) -> Json<Value> {
    let start = std::time::Instant::now();
    let db_ok = sqlx::query_scalar::<_, i32>("SELECT 1")
        .fetch_one(&state.db)
        .await
        .is_ok();

    let checks = if db_ok {
        json!({ "database": { "status": "ok", "latency": format!("{}ms", start.elapsed().as_millis()) } })
    } else {
        json!({ "database": { "status": "error", "message": "Khong query duoc database" } })
    };

    // Memory: không có API chuẩn trong Rust — đọc /proc/self/statm (Linux),
    // nếu không có thì báo 0MB (deviation nhỏ so với process.memoryUsage).
    let rss_mb = std::fs::read_to_string("/proc/self/statm")
        .ok()
        .and_then(|s| {
            s.split_whitespace()
                .nth(1)
                .and_then(|v| v.parse::<u64>().ok())
        })
        .map(|pages| pages * 4096 / 1024 / 1024)
        .unwrap_or(0);

    let uptime = state.started.elapsed().as_secs();

    ok(
        &uri.to_string(),
        json!({
            "status": if db_ok { "ok" } else { "degraded" },
            "timestamp": crate::response::iso_z(),
            "checks": {
                "database": checks["database"].clone(),
                "memory": { "status": "ok", "rss": format!("{rss_mb}MB"), "heapUsed": format!("{rss_mb}MB"), "heapTotal": format!("{rss_mb}MB") },
                "uptime": { "status": "ok", "seconds": uptime, "formatted": format_uptime(uptime) },
                "environment": state.config.node_env,
                "version": state.config.app_version,
            }
        }),
    )
}

async fn live(OriginalUri(uri): OriginalUri) -> Json<Value> {
    ok(
        &uri.to_string(),
        json!({ "status": "ok", "live": true, "timestamp": crate::response::iso_z() }),
    )
}
