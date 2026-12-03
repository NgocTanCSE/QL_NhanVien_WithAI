use axum::Json;
use chrono::{DateTime, NaiveDateTime, Utc};
use serde::Serialize;
use serde_json::{json, Value};

/// Envelope THÀNH CÔNG chuẩn (port từ TransformInterceptor):
/// {"success":true,"data":...,"timestamp":"...Z","path":"..."}
pub fn ok<T: Serialize>(uri: &str, data: T) -> Json<Value> {
    Json(json!({
        "success": true,
        "data": data,
        "timestamp": iso_z(),
        "path": uri,
    }))
}

/// Timestamp ISO millisecond + Z (khớp Date.toISOString() của JS): %Y-%m-%dT%H:%M:%S%.3fZ
pub fn iso_z() -> String {
    Utc::now().format("%Y-%m-%dT%H:%M:%S%.3fZ").to_string()
}

/// Serializer serde cho DateTime<Utc> → "2026-12-03T07:53:00.123Z" (dùng cho @serde(serialize_with)).
/// Export cho R1-A2 (models) theo plan-rust §R1-A2.
pub fn ser_iso_z<S>(dt: &DateTime<Utc>, serializer: S) -> Result<S::Ok, S::Error>
where
    S: serde::Serializer,
{
    serializer.serialize_str(&dt.format("%Y-%m-%dT%H:%M:%S%.3fZ").to_string())
}

/// Serializer serde cho NaiveDateTime → "2026-12-03T07:53:00.123Z".
/// Export cho R1-A2 (models) theo plan-rust §R1-A2.
pub fn ser_naive_z<S>(dt: &NaiveDateTime, serializer: S) -> Result<S::Ok, S::Error>
where
    S: serde::Serializer,
{
    serializer.serialize_str(&dt.format("%Y-%m-%dT%H:%M:%S%.3fZ").to_string())
}
