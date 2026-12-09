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

//! GET /metrics — Prometheus exposition format (thay prom-client của BE cũ).
//! RAW response (không bọc envelope). Counters tối thiểu: uptime + build info.

use axum::extract::State;
use axum::http::header;
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use axum::Router;
use std::sync::atomic::{AtomicU64, Ordering};

use crate::state::AppState;

static REQUESTS_TOTAL: AtomicU64 = AtomicU64::new(0);

pub fn router() -> Router<AppState> {
    Router::new().route("/metrics", get(metrics))
}

async fn metrics(State(state): State<AppState>) -> Response {
    let total = REQUESTS_TOTAL.fetch_add(1, Ordering::Relaxed) + 1;
    let body = format!(
        "# HELP ats_requests_total Total requests observed by /metrics handler\n\
         # TYPE ats_requests_total counter\n\
         ats_requests_total {total}\n\
         # HELP ats_uptime_seconds Process uptime in seconds\n\
         # TYPE ats_uptime_seconds gauge\n\
         ats_uptime_seconds {}\n\
         # HELP ats_build_info Build info\n\
         # TYPE ats_build_info gauge\n\
         ats_build_info{{version=\"{}\"}} 1.0\n",
        state.started.elapsed().as_secs(),
        state.config.app_version,
    );
    (
        [(
            header::CONTENT_TYPE,
            "text/plain; version=0.0.4; charset=utf-8",
        )],
        body,
    )
        .into_response()
}
