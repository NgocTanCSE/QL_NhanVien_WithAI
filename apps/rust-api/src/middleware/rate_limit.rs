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

//! Rate limit — port từ `apps/backend/src/common/middleware/rate-limit.middleware.ts`.
//! In-memory (nhánh fallback của bản cũ): 100 requests / 60s / IP, dọn entry hết hạn,
//! trần 5000 IP. Vượt → 429 envelope giống format lỗi chuẩn.

use std::time::{Duration, Instant};

use axum::extract::{Request, State};
use axum::http::StatusCode;
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};
use serde_json::json;

use crate::response::iso_z;
use crate::state::AppState;

/// Cho phép override khi test/parity (mặc định 100 req/60s như TS).
fn max_requests() -> u32 {
    std::env::var("RATE_LIMIT_MAX")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(100)
}
fn window() -> Duration {
    Duration::from_secs(
        std::env::var("RATE_LIMIT_WINDOW_SEC")
            .ok()
            .and_then(|v| v.parse().ok())
            .unwrap_or(60),
    )
}
const MAX_TRACKED_IPS: usize = 5000;

fn client_ip(req: &Request) -> String {
    if let Some(v) = req
        .headers()
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
    {
        if let Some(first) = v.split(',').next() {
            let first = first.trim();
            if !first.is_empty() {
                return first.to_string();
            }
        }
    }
    if let Some(v) = req.headers().get("x-real-ip").and_then(|v| v.to_str().ok()) {
        if !v.is_empty() {
            return v.to_string();
        }
    }
    "unknown".to_string()
}

pub async fn rate_limit_middleware(
    State(state): State<AppState>,
    req: Request,
    next: Next,
) -> Response {
    let ip = client_ip(&req);
    let path = req.uri().to_string();

    // Static mode: chỉ rate-limit API `/api/*`; asset/SPA không đốt quota.
    if state.static_mode && !path.starts_with("/api") {
        return next.run(req).await;
    }

    {
        let mut map = state.rate.lock().unwrap();
        let now = Instant::now();

        if map.len() > MAX_TRACKED_IPS {
            map.retain(|_, r| now.duration_since(r.start) <= window());
        }

        let record = map
            .get_mut(&ip)
            .filter(|r| now.duration_since(r.start) <= window());

        match record {
            Some(r) if r.count >= max_requests() => {
                let body = json!({
                    "success": false,
                    "error": {
                        "statusCode": 429,
                        "message": "Too many requests - please try again later",
                        "timestamp": iso_z(),
                        "path": path,
                    }
                });
                return (StatusCode::TOO_MANY_REQUESTS, axum::Json(body)).into_response();
            }
            Some(r) => r.count += 1,
            None => {
                map.insert(
                    ip,
                    crate::state::RateRecord {
                        count: 1,
                        start: now,
                    },
                );
            }
        }
    }

    next.run(req).await
}
