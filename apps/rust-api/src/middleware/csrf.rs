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

//! CSRF middleware — port 1:1 `apps/backend/src/common/middleware/csrf.middleware.ts`.
//!
//! - Safe method (GET/HEAD/OPTIONS): set cookie `XSRF-TOKEN` (JS đọc được), next.
//! - Unsafe (POST/PUT/PATCH/DELETE), FAIL-CLOSED theo thứ tự:
//!   1) `sec-fetch-site: cross-site` → 403.
//!   2) Có Origin (hoặc origin từ Referer) → phải thuộc allowlist → sai → 403.
//!   3) Có cookie XSRF-TOKEN → header `x-xsrf-token` phải tồn tại & khớp → sai → 403.
//!      (Cookie vắng = người dùng lần đầu chưa GET backend → bỏ qua so sánh.)
//!   4) Không Origin/Referer/sec-fetch-site → server-to-server (BFF cũ/axios) → next.

use axum::extract::{Request, State};
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};
use uuid::Uuid;

use crate::config::normalize_origin;
use crate::error::AppError;
use crate::state::AppState;

pub const CSRF_COOKIE_NAME: &str = "XSRF-TOKEN";
pub const CSRF_HEADER_NAME: &str = "x-xsrf-token";

pub fn is_safe_method(method: &str) -> bool {
    matches!(method, "GET" | "HEAD" | "OPTIONS")
}

/// 64 ký tự hex (tương đương randomBytes(32).toString('hex') của Node).
pub fn random_token() -> String {
    format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple())
}

fn header<'a>(headers: &'a HeaderMap, name: &str) -> Option<&'a str> {
    headers.get(name).and_then(|v| v.to_str().ok())
}

fn cookie_token(headers: &HeaderMap) -> Option<String> {
    let cookie_header = header(headers, "cookie")?;
    for part in cookie_header.split(';') {
        let part = part.trim();
        if let Some(value) = part.strip_prefix(&format!("{CSRF_COOKIE_NAME}=")) {
            if !value.is_empty() {
                return Some(value.to_string());
            }
        }
    }
    None
}

fn origin_of(referer: &str) -> Option<String> {
    // Không kéo thêm crate URL: tách scheme://host[:port] thủ công.
    let scheme_end = referer.find("://")?;
    let scheme = &referer[..scheme_end];
    let rest = &referer[scheme_end + 3..];
    let host_end = rest.find('/').unwrap_or(rest.len());
    let host = &rest[..host_end];
    if host.is_empty() {
        None
    } else {
        Some(format!("{scheme}://{host}"))
    }
}

/// Kiểm tra CSRF cho request UNSAFE. Trả Err(message) để middleware 403.
pub fn check_unsafe(headers: &HeaderMap, allowed_origins: &[String]) -> Result<(), &'static str> {
    // Rule 1: cross-site luôn chặn.
    if header(headers, "sec-fetch-site") == Some("cross-site") {
        return Err("CSRF: cross-site request rejected");
    }

    // Rule 2: browser request (có Origin hoặc Referer) → origin phải trong allowlist.
    let origin = header(headers, "origin")
        .map(|s| s.to_string())
        .or_else(|| header(headers, "referer").and_then(origin_of));

    if let Some(origin) = origin {
        let origin = normalize_origin(&origin);
        // Same-origin (Origin host == Host header) luôn hợp lệ, kể cả khi domain
        // production chưa được khai báo trong CORS_ORIGINS.
        let origin_host = origin
            .split("://")
            .nth(1)
            .and_then(|rest| rest.split('/').next());
        let same_origin = match (origin_host, header(headers, "host")) {
            (Some(o), Some(h)) => o.eq_ignore_ascii_case(h),
            _ => false,
        };
        let allowed = same_origin
            || allowed_origins
                .iter()
                .any(|a| normalize_origin(a) == origin);
        if !allowed {
            return Err("CSRF origin not allowed");
        }

        // Rule 3: nếu có cookie XSRF-TOKEN → header phải khớp.
        if let Some(cookie) = cookie_token(headers) {
            match header(headers, CSRF_HEADER_NAME) {
                Some(h) if h == cookie => {}
                _ => return Err("CSRF token mismatch"),
            }
        }
        return Ok(());
    }

    // Rule 4: không Origin/Referer/sec-fetch-site → server-to-server → cho qua.
    Ok(())
}

fn set_token_cookie(res: &mut Response, token: &str, secure: bool) {
    let mut value = format!("{CSRF_COOKIE_NAME}={token}; Path=/; SameSite=Lax");
    if secure {
        value.push_str("; Secure");
    }
    if let Ok(v) = HeaderValue::from_str(&value) {
        res.headers_mut().append(header::SET_COOKIE, v);
    }
}

pub async fn csrf_middleware(State(state): State<AppState>, req: Request, next: Next) -> Response {
    let safe = is_safe_method(req.method().as_str());

    if !safe {
        let allowed = state.config.csrf_allowed_origins();
        if let Err(message) = check_unsafe(req.headers(), &allowed) {
            return AppError {
                status: StatusCode::FORBIDDEN,
                message: message.to_string(),
            }
            .into_response();
        }
    }

    let mut res = next.run(req).await;

    if safe {
        set_token_cookie(&mut res, &random_token(), state.config.is_prod);
    }

    res
}
