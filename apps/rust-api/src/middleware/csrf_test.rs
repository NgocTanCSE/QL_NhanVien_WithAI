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

//! 11 unit test port từ `apps/backend/src/common/middleware/csrf.middleware.spec.ts`.

use axum::http::{HeaderMap, HeaderName, HeaderValue};

use super::csrf::{check_unsafe, is_safe_method, random_token};

fn headers(pairs: &[(&str, &str)]) -> HeaderMap {
    let mut h = HeaderMap::new();
    for (k, v) in pairs {
        h.append(
            HeaderName::from_bytes(k.as_bytes()).unwrap(),
            HeaderValue::from_str(v).unwrap(),
        );
    }
    h
}

fn allowed() -> Vec<String> {
    vec![
        "http://localhost:3000".to_string(),
        "http://localhost:8080".to_string(),
    ]
}

#[test]
fn a_safe_methods() {
    assert!(is_safe_method("GET"));
    assert!(is_safe_method("HEAD"));
    assert!(is_safe_method("OPTIONS"));
    assert!(!is_safe_method("POST"));
    assert!(!is_safe_method("PUT"));
    assert!(!is_safe_method("PATCH"));
    assert!(!is_safe_method("DELETE"));
}

#[test]
fn a_token_generation() {
    let t = random_token();
    assert_eq!(t.len(), 64);
    assert!(t.chars().all(|c| c.is_ascii_hexdigit()));
    assert_ne!(t, random_token());
}

#[test]
fn b_allowed_origin_with_matching_cookie_header() {
    let h = headers(&[
        ("origin", "http://localhost:3000"),
        ("cookie", "XSRF-TOKEN=abc"),
        ("x-xsrf-token", "abc"),
    ]);
    assert_eq!(check_unsafe(&h, &allowed()), Ok(()));
}

#[test]
fn c_evil_origin_rejected_even_with_valid_tokens() {
    let h = headers(&[
        ("origin", "https://evil.com"),
        ("cookie", "XSRF-TOKEN=abc"),
        ("x-xsrf-token", "abc"),
    ]);
    assert_eq!(check_unsafe(&h, &allowed()), Err("CSRF origin not allowed"));
}

#[test]
fn d1_cookie_header_mismatch_rejected() {
    let h = headers(&[
        ("origin", "http://localhost:3000"),
        ("cookie", "XSRF-TOKEN=abc"),
        ("x-xsrf-token", "different"),
    ]);
    assert_eq!(check_unsafe(&h, &allowed()), Err("CSRF token mismatch"));
}

#[test]
fn d2_cookie_without_header_rejected() {
    let h = headers(&[
        ("origin", "http://localhost:3000"),
        ("cookie", "XSRF-TOKEN=abc"),
    ]);
    assert_eq!(check_unsafe(&h, &allowed()), Err("CSRF token mismatch"));
}

#[test]
fn e_first_login_without_cookie_passes() {
    let h = headers(&[("origin", "http://localhost:3000")]);
    assert_eq!(check_unsafe(&h, &allowed()), Ok(()));
}

#[test]
fn f_server_to_server_without_origin_passes() {
    let h = headers(&[("cookie", "XSRF-TOKEN=abc")]);
    assert_eq!(check_unsafe(&h, &allowed()), Ok(()));
}

#[test]
fn g_cross_site_sec_fetch_site_rejected_first() {
    let h = headers(&[
        ("sec-fetch-site", "cross-site"),
        ("origin", "http://localhost:3000"),
        ("cookie", "XSRF-TOKEN=abc"),
        ("x-xsrf-token", "abc"),
    ]);
    assert_eq!(
        check_unsafe(&h, &allowed()),
        Err("CSRF: cross-site request rejected")
    );
}

#[test]
fn h_cookie_without_origin_passes() {
    // Request qua BFF không có Origin nhưng có cookie forward — không phải browser CSRF.
    let h = headers(&[("cookie", "ats_access_token=x; XSRF-TOKEN=abc")]);
    assert_eq!(check_unsafe(&h, &allowed()), Ok(()));
}

#[test]
fn j_same_origin_host_allowed_even_if_not_in_list() {
    let h = headers(&[
        ("origin", "http://127.0.0.1:8080"),
        ("host", "127.0.0.1:8080"),
    ]);
    assert_eq!(check_unsafe(&h, &allowed()), Ok(()));
}

#[test]
fn k_evil_origin_does_not_match_host() {
    let h = headers(&[("origin", "https://evil.com"), ("host", "127.0.0.1:8080")]);
    assert_eq!(check_unsafe(&h, &allowed()), Err("CSRF origin not allowed"));
}

#[test]
fn i_referer_origin_allowed_and_evil() {
    let ok = headers(&[("referer", "http://localhost:8080/dashboard?x=1")]);
    assert_eq!(check_unsafe(&ok, &allowed()), Ok(()));

    let evil = headers(&[("referer", "https://evil.com/attack")]);
    assert_eq!(
        check_unsafe(&evil, &allowed()),
        Err("CSRF origin not allowed")
    );
}
