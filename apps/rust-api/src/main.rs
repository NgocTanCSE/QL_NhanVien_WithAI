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

//! ats-api — axum + SQLx (BE hợp nhất, thay stack Node cũ).
//! Envelope JSON giữ nguyên contract; cookie ats_access_token set tại đây.

use std::sync::Arc;

use axum::extract::{OriginalUri, Request, State};
use axum::http::{header, HeaderValue};
use axum::middleware::{self as axum_mw, Next};
use axum::response::{IntoResponse, Response};
use axum::Router;
use tower_http::cors::{AllowOrigin, CorsLayer};
use tower_http::trace::TraceLayer;

use ats_api::config::Config;
use ats_api::error::AppError;
use ats_api::middleware as ats_middleware;
use ats_api::modules;
use ats_api::state::AppState;

async fn fallback_404(OriginalUri(uri): OriginalUri) -> AppError {
    AppError::not_found(format!("Cannot find {}", uri))
}

/// Cache-Control cho static: index/SPA no-store, asset hash immutable.
/// Tránh browser giữ index.html cũ trỏ CSS/JS hash cũ (gây vỡ layout).
async fn static_cache_middleware(
    State(state): State<AppState>,
    req: Request,
    next: Next,
) -> Response {
    let path = req.uri().path().to_string();
    let is_api = path.starts_with("/api")
        || path == "/health"
        || path.starts_with("/health/")
        || path == "/metrics";
    let mut res = next.run(req).await;
    if state.static_mode && !is_api {
        let cache = if path == "/" || path.ends_with(".html") || !path.contains('.') {
            "no-store, no-cache, must-revalidate"
        } else {
            "public, max-age=31536000, immutable"
        };
        if let Ok(v) = HeaderValue::from_str(cache) {
            res.headers_mut().insert(header::CACHE_CONTROL, v);
        }
    }
    res
}

/// SPA fallback: trả index.html với 200 cho mọi route FE (ServeDir::fallback
/// giữ nguyên status 200, khác not_found_service vốn ép 404).
async fn spa_index(State(state): State<AppState>) -> Response {
    let index = format!("{}/index.html", state.config.static_dir);
    match tokio::fs::read(index).await {
        Ok(bytes) => (
            axum::http::StatusCode::OK,
            [(axum::http::header::CONTENT_TYPE, "text/html; charset=utf-8")],
            bytes,
        )
            .into_response(),
        Err(_) => AppError::not_found("FE chưa build (thiếu index.html)").into_response(),
    }
}

/// Toàn bộ API (118 route). Khi serve FE static, router này được nest dưới `/api`
/// để tránh trùng path với route FE (`/jobs`, `/jobs/:id`, ...).
fn api_router() -> Router<AppState> {
    Router::new()
        .merge(modules::health::router())
        .merge(modules::monitoring::router())
        .merge(modules::auth::router())
        .merge(modules::ai::router())
        .merge(modules::applications::router())
        .merge(modules::audit::router())
        .merge(modules::candidates::router())
        .merge(modules::comments::router())
        .merge(modules::employees::router())
        .merge(modules::evaluations::router())
        .merge(modules::interviews::router())
        .merge(modules::jobs::router())
        .merge(modules::leaves::router())
        .merge(modules::notifications::router())
        .merge(modules::offers::router())
        .merge(modules::payslips::router())
        .merge(modules::posts::router())
        .merge(modules::reports::router())
        .merge(modules::storage::router())
        .merge(modules::tests::router())
        .merge(modules::users::router())
        .fallback(fallback_404)
}

fn build_router(state: AppState) -> Router {
    let app: Router<AppState> = if state.static_mode {
        // Root: FE static + health/metrics cho infra. API: `/api/*`.
        let spa = Router::new().fallback(spa_index).with_state(state.clone());
        let serve = tower_http::services::ServeDir::new(&state.config.static_dir).fallback(spa);
        Router::new()
            .merge(modules::health::router())
            .merge(modules::monitoring::router())
            .nest("/api", api_router())
            .fallback_service(serve)
    } else {
        // API-only (dev/parity): giữ nguyên path gốc như contract.
        api_router()
    };

    // Rate limit (trong) → CSRF (ngoài) → Trace → CORS (ngoài cùng, xử lý preflight).
    let app = app
        .layer(axum_mw::from_fn_with_state(
            state.clone(),
            static_cache_middleware,
        ))
        .layer(axum_mw::from_fn_with_state(
            state.clone(),
            ats_middleware::rate_limit::rate_limit_middleware,
        ))
        .layer(axum_mw::from_fn_with_state(
            state.clone(),
            ats_middleware::csrf::csrf_middleware,
        ))
        .layer(TraceLayer::new_for_http())
        .layer({
            let origins: Vec<_> = state
                .config
                .cors_allowlist()
                .iter()
                .filter_map(|o| o.parse().ok())
                .collect();
            CorsLayer::new()
                .allow_origin(AllowOrigin::list(origins))
                .allow_credentials(true)
                .allow_methods([
                    axum::http::Method::GET,
                    axum::http::Method::POST,
                    axum::http::Method::PUT,
                    axum::http::Method::PATCH,
                    axum::http::Method::DELETE,
                    axum::http::Method::OPTIONS,
                ])
                .allow_headers([
                    axum::http::header::ACCEPT,
                    axum::http::header::ACCEPT_LANGUAGE,
                    axum::http::header::AUTHORIZATION,
                    axum::http::header::CONTENT_TYPE,
                    axum::http::header::COOKIE,
                    axum::http::HeaderName::from_static("x-xsrf-token"),
                    axum::http::HeaderName::from_static("x-request-id"),
                ])
        });

    app.with_state(state)
}

#[tokio::main]
async fn main() {
    // rustls cần chọn CryptoProvider mặc định trước khi tạo reqwest::Client.
    let _ = rustls::crypto::aws_lc_rs::default_provider().install_default();
    dotenvy::dotenv().ok();
    tracing_subscriber::fmt::init();

    let config = Arc::new(Config::from_env());
    let port = config.port;
    let pool = ats_api::db::connect(&config.database_url).await;
    ats_api::db::run_migrations(&pool)
        .await
        .expect("run migrations failed");

    // Tự seed khi DB trống (lần đầu `docker compose up`), tránh bước chạy riêng.
    // Đặt AUTO_SEED=false để tắt (DB production đã có dữ liệu thật).
    let auto_seed = std::env::var("AUTO_SEED")
        .map(|v| v != "false" && v != "0")
        .unwrap_or(true);
    if auto_seed {
        let count: i64 = sqlx::query_scalar("SELECT count(*) FROM users")
            .fetch_one(&pool)
            .await
            .expect("check users count failed");
        if count == 0 {
            tracing::info!("DB trống — tự động seed dữ liệu mẫu");
            ats_api::db::seed::seed_all(&pool)
                .await
                .expect("auto seed failed");
        }
    }

    let mut state = AppState::new(pool, config);
    state.static_mode =
        std::path::Path::new(&format!("{}/index.html", state.config.static_dir)).exists();
    let app = build_router(state);

    let addr = std::net::SocketAddr::from(([0, 0, 0, 0], port));
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .unwrap_or_else(|e| panic!("bind {addr} failed: {e}"));
    println!("ats-api (Rust) listening on http://{addr}");
    axum::serve(listener, app).await.expect("server error");
}
