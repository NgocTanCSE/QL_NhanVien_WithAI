// SCAFFOLD TẠM — R1-A1 sẽ thay thế toàn bộ file này.
// Mục đích: crate compile được ngay để 2 agent khác chạy song song.
mod db;

use axum::{routing::get, Json, Router};
use serde_json::{json, Value};

async fn health() -> Json<Value> {
    Json(json!({
        "success": true,
        "data": { "status": "ok", "service": "ats-api-rust", "scaffold": true },
        "timestamp": "1970-01-01T00:00:00.000Z",
        "path": "/health"
    }))
}

#[tokio::main]
async fn main() {
    let app = Router::new().route("/health", get(health));
    let addr = "0.0.0.0:8080";
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("bind 8080");
    println!("ats-api scaffold listening on http://{addr}");
    axum::serve(listener, app).await.expect("serve");
}
