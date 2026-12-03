//! ats-api — axum + SQLx (thay NestJS backend + BFF Next.js).
//! Envelope JSON giữ nguyên contract; cookie ats_access_token set tại đây.

use std::sync::Arc;

use axum::extract::OriginalUri;
use axum::middleware as axum_mw;
use axum::Router;
use tower_http::cors::{AllowOrigin, CorsLayer};
use tower_http::trace::TraceLayer;

use ats_api::config::Config;
use ats_api::error::AppError;
use ats_api::modules;
use ats_api::state::AppState;
use ats_api::middleware as ats_middleware;

async fn fallback_404(OriginalUri(uri): OriginalUri) -> AppError {
    AppError::not_found(format!("Cannot find {}", uri))
}

fn build_router(state: AppState) -> Router {
    let mut app: Router<AppState> = Router::new()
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
        .merge(modules::users::router());

    // Rate limit (trong) → CSRF (ngoài) → Trace → CORS (ngoài cùng, xử lý preflight).
    app = app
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

    let index_path = format!("{}/index.html", state.config.static_dir);
    if std::path::Path::new(&index_path).exists() {
        let serve = tower_http::services::ServeDir::new(&state.config.static_dir)
            .not_found_service(tower_http::services::ServeFile::new(&index_path));
        app.with_state(state).fallback_service(serve)
    } else {
        app.with_state(state).fallback(fallback_404)
    }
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
    let state = AppState::new(pool, config);
    let app = build_router(state);

    let addr = std::net::SocketAddr::from(([0, 0, 0, 0], port));
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .unwrap_or_else(|e| panic!("bind {addr} failed: {e}"));
    println!("ats-api (Rust) listening on http://{addr}");
    axum::serve(listener, app).await.expect("server error");
}
