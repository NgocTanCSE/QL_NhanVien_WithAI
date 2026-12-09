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
