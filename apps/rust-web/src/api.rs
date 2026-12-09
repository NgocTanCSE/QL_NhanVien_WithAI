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

//! API client (port lib/api.ts).
//!
//! - GET/POST/PUT/DELETE JSON qua gloo-net (fetch), `credentials: include`.
//! - Header `x-xsrf-token` đọc từ cookie XSRF-TOKEN (port interceptor y hệt).
//! - Unwrap envelope `{success,data}` thành `data`; lỗi → `ApiError` đọc `error.message`.
//! - 401 → clear ats_user + redirect `/login?unauthorized=1`.
//! - Multipart (apply CV): `post_form` dùng `web_sys::FormData` làm body — browser tự
//!   set `Content-Type: multipart/form-data; boundary=...`.

use gloo_net::http::{Request, RequestBuilder};
use serde::de::DeserializeOwned;
use serde_json::Value;
use wasm_bindgen_futures::JsFuture;

use crate::auth;

/// Base URL API. Dev: trunk serve ở :8090, API Rust ở :8080. Prod: axum serve static cùng origin.
pub fn api_base() -> String {
    let Some(win) = web_sys::window() else {
        return String::new();
    };
    let origin = win.location().origin().unwrap_or_default();
    if origin.ends_with(":8090") {
        // Dev: trunk serve :8090 → API Rust :8080 (API-only, path gốc).
        "http://localhost:8080".to_string()
    } else {
        // Production: axum serve FE ở root, API nest dưới /api.
        format!("{origin}/api")
    }
}

/// Đọc cookie XSRF-TOKEN (JS-visible cookie mà backend set ở safe method).
fn xsrf_token() -> Option<String> {
    use wasm_bindgen::JsCast;
    let win = web_sys::window()?;
    let doc: web_sys::HtmlDocument = win.document()?.dyn_into().ok()?;
    let cookie = doc.cookie().ok()?;
    for part in cookie.split(';') {
        let part = part.trim();
        if let Some(v) = part.strip_prefix("XSRF-TOKEN=") {
            if !v.is_empty() {
                return Some(v.to_string());
            }
        }
    }
    None
}

/// Lỗi API — tương đương `err.response?.data?.message` của axios ở FE TS.
#[derive(Debug, Clone)]
pub struct ApiError {
    pub status: Option<u16>,
    pub message: String,
}

impl std::fmt::Display for ApiError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self.status {
            Some(s) => write!(f, "HTTP {s}: {}", self.message),
            None => f.write_str(&self.message),
        }
    }
}

impl std::error::Error for ApiError {}

fn decode_error_message(body: &Value) -> String {
    body.pointer("/error/message")
        .and_then(|m| m.as_str())
        .filter(|s| !s.is_empty())
        .map(str::to_string)
        .or_else(|| {
            body.get("message")
                .and_then(|m| m.as_str())
                .map(str::to_string)
        })
        .unwrap_or_else(|| "Có lỗi xảy ra".to_string())
}

/// Unwrap envelope + xử lý 401 (port interceptor response của lib/api.ts).
async fn parse_response(res: gloo_net::http::Response) -> Result<Value, ApiError> {
    let status = res.status();
    let text = res.text().await.map_err(|e| ApiError {
        status: Some(status),
        message: format!("Không đọc được phản hồi: {e}"),
    })?;
    let Ok(value) = serde_json::from_str::<Value>(&text) else {
        return Err(ApiError {
            status: Some(status),
            message: format!("Phản hồi không phải JSON (HTTP {status})"),
        });
    };
    if status == 401 {
        auth::clear_user();
        if let Some(win) = web_sys::window() {
            let _ = win.location().set_href("/login?unauthorized=1");
        }
    }
    if (200..300).contains(&status) && value.get("success").and_then(|v| v.as_bool()) == Some(true)
    {
        Ok(value.get("data").cloned().unwrap_or(Value::Null))
    } else {
        Err(ApiError {
            status: Some(status),
            message: decode_error_message(&value),
        })
    }
}

/// Build RequestBuilder chuẩn: header x-xsrf-token + credentials include (port interceptor request).
fn request_builder(method: &str, url: &str) -> Result<RequestBuilder, ApiError> {
    let rb = match method {
        "GET" => Request::get(url),
        "POST" => Request::post(url),
        "PUT" => Request::put(url),
        "DELETE" => Request::delete(url),
        other => {
            return Err(ApiError {
                status: None,
                message: format!("Method không hỗ trợ: {other}"),
            })
        }
    };
    let rb = if let Some(token) = xsrf_token() {
        rb.header("x-xsrf-token", &token)
    } else {
        rb
    };
    Ok(rb.credentials(web_sys::RequestCredentials::Include))
}

/// GET JSON → unwrap envelope → deserialize `data`.
pub async fn get_json<T: DeserializeOwned>(path: &str) -> Result<T, ApiError> {
    let url = format!("{}{}", api_base(), path);
    let res = request_builder("GET", &url)?
        .send()
        .await
        .map_err(|e| ApiError {
            status: None,
            message: e.to_string(),
        })?;
    let value = parse_response(res).await?;
    Ok(serde_json::from_value(value).map_err(|e| ApiError {
        status: None,
        message: format!("Dữ liệu không khớp kiểu: {e}"),
    })?)
}

/// POST JSON body → unwrap envelope → deserialize `data`.
pub async fn post_json<T: DeserializeOwned>(path: &str, body: &Value) -> Result<T, ApiError> {
    let url = format!("{}{}", api_base(), path);
    let req = request_builder("POST", &url)?
        .json(body)
        .map_err(|e| ApiError {
            status: None,
            message: format!("Body JSON không hợp lệ: {e}"),
        })?;
    let res = req.send().await.map_err(|e| ApiError {
        status: None,
        message: e.to_string(),
    })?;
    let value = parse_response(res).await?;
    Ok(serde_json::from_value(value).map_err(|e| ApiError {
        status: None,
        message: format!("Dữ liệu không khớp kiểu: {e}"),
    })?)
}

/// PUT JSON body → unwrap envelope → deserialize `data`.
pub async fn put_json<T: DeserializeOwned>(path: &str, body: &Value) -> Result<T, ApiError> {
    let url = format!("{}{}", api_base(), path);
    let req = request_builder("PUT", &url)?
        .json(body)
        .map_err(|e| ApiError {
            status: None,
            message: format!("Body JSON không hợp lệ: {e}"),
        })?;
    let res = req.send().await.map_err(|e| ApiError {
        status: None,
        message: e.to_string(),
    })?;
    let value = parse_response(res).await?;
    Ok(serde_json::from_value(value).map_err(|e| ApiError {
        status: None,
        message: format!("Dữ liệu không khớp kiểu: {e}"),
    })?)
}

/// DELETE → unwrap envelope → deserialize `data`.
pub async fn delete_json<T: DeserializeOwned>(path: &str) -> Result<T, ApiError> {
    let url = format!("{}{}", api_base(), path);
    let res = request_builder("DELETE", &url)?
        .send()
        .await
        .map_err(|e| ApiError {
            status: None,
            message: e.to_string(),
        })?;
    let value = parse_response(res).await?;
    Ok(serde_json::from_value(value).map_err(|e| ApiError {
        status: None,
        message: format!("Dữ liệu không khớp kiểu: {e}"),
    })?)
}

/// POST multipart FormData (nộp CV). Browser tự set Content-Type + boundary.
/// DEVIATION ghi chú: gloo-net 0.6 không có helper multipart — dùng `.body(FormData)`
/// (web_sys RequestInit.body), fetch API vẫn xử lý đúng.
pub async fn post_form(path: &str, form: &web_sys::FormData) -> Result<Value, ApiError> {
    let url = format!("{}{}", api_base(), path);
    let req = request_builder("POST", &url)?
        .body(form.clone())
        .map_err(|e| ApiError {
            status: None,
            message: format!("Không build được request: {e}"),
        })?;
    let res = req.send().await.map_err(|e| ApiError {
        status: None,
        message: e.to_string(),
    })?;
    parse_response(res).await
}

/// Sleep dùng Promise + setTimeout (web). Dùng cho poll interval, redirect delay.
pub async fn sleep(ms: u32) {
    let Some(win) = web_sys::window() else { return };
    let promise = js_sys::Promise::new(&mut |resolve, _| {
        let _ = win.set_timeout_with_callback_and_timeout_and_arguments(
            &resolve,
            ms as i32,
            &js_sys::Array::new(),
        );
    });
    let _ = JsFuture::from(promise).await;
}

/// Đọc query param từ URL hiện tại (port useSearchParams — Dioxus 0.6 CSR không có sẵn).
pub fn query_param(name: &str) -> Option<String> {
    let search = web_sys::window()?.location().search().ok()?;
    for pair in search.trim_start_matches('?').split('&') {
        if pair.is_empty() {
            continue;
        }
        let mut it = pair.splitn(2, '=');
        let k = it.next()?;
        let v = it.next().unwrap_or("");
        if k == name {
            return Some(percent_decode(v));
        }
    }
    None
}

/// Giải mã `%XX` và `+` (URL query). Không dùng external crate.
pub fn percent_decode(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        match bytes[i] {
            b'%' if i + 2 < bytes.len() => {
                let h = (bytes[i + 1] as char).to_digit(16);
                let l = (bytes[i + 2] as char).to_digit(16);
                match (h, l) {
                    (Some(h), Some(l)) => {
                        out.push((h * 16 + l) as u8);
                        i += 3;
                    }
                    _ => {
                        out.push(bytes[i]);
                        i += 1;
                    }
                }
            }
            b'+' => {
                out.push(b' ');
                i += 1;
            }
            c => {
                out.push(c);
                i += 1;
            }
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}
