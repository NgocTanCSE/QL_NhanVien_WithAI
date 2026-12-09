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

//! Shared helpers cho 15 page HR/Admin (không đụng chạm api.rs/types.rs/dashboard).
//! Ngày/thời gian: "YYYY-MM-DD[THH:MM:SS...]" → "DD/MM/YYYY[ HH:MM]" vi-VN.
//! CSV download: Blob URL + anchor qua `Element` (web-sys feature HtmlElement
//! đã được bật bởi dioxus-web — KHÔNG cần sửa Cargo.toml).

use wasm_bindgen::JsValue;

/// "2026-07-15..." → "15/07/2026"; input không khớp/missing → raw hoặc "—".
pub fn iso_date_str(d: &str) -> String {
    let d = d.trim();
    let b = d.as_bytes();
    // YYYY-MM-DD: kiểm tra đúng 2 chữ số cho tháng/ngày (trước đây split 1 ký tự
    // làm ngày luôn trả raw ISO).
    if b.len() >= 10
        && b[4] == b'-'
        && b[7] == b'-'
        && b[..4].iter().all(u8::is_ascii_digit)
        && b[5..7].iter().all(u8::is_ascii_digit)
        && b[8..10].iter().all(u8::is_ascii_digit)
    {
        return format!("{}/{}/{}", &d[8..10], &d[5..7], &d[0..4]);
    }
    d.to_string()
}

pub fn iso_date(raw: Option<String>) -> String {
    let Some(d) = raw else {
        return "—".to_string();
    };
    let out = iso_date_str(&d);
    if out.is_empty() {
        "—".to_string()
    } else {
        out
    }
}

/// ISO datetime → "DD/MM/YYYY HH:MM"; missing → "—".
pub fn iso_datetime(raw: Option<String>) -> String {
    let Some(d) = raw else {
        return "—".to_string();
    };
    let d = d.trim();
    if d.is_empty() {
        return "—".to_string();
    }
    let date = iso_date_str(d);
    let time = d.get(11..16).unwrap_or("00:00");
    format!("{date} {time}")
}

/// Số ngày nghỉ: ceil((end - start)/ngày) + 1 (port calculateDays).
pub fn leave_days(start: Option<String>, end: Option<String>) -> Option<i64> {
    fn day_index(s: Option<String>) -> Option<f64> {
        let raw = s?;
        let d = raw.trim();
        if d.len() < 10 {
            return None;
        }
        let y: f64 = d[0..4].parse().ok()?;
        let m: f64 = d[5..7].parse().ok()?;
        let day: f64 = d[8..10].parse().ok()?;
        let date = chrono::NaiveDate::from_ymd_opt(y as i32, m as u32, day as u32)?;
        let ts = date.and_hms_opt(0, 0, 0)?.and_utc().timestamp() as f64;
        Some(ts / 86_400.0)
    }
    let diff = day_index(end)? - day_index(start)?;
    Some((diff.ceil() as i64) + 1)
}

/// Tỷ lệ phần trăm, ràng bởi 0..=100.
pub fn pct(part: i64, total: i64) -> i64 {
    if total <= 0 {
        return 0;
    }
    ((part * 100) / total).clamp(0, 100)
}

/// Tải file CSV (Blob + anchor). Không dùng external crate.
pub fn download_csv(filename: &str, headers: &[&str], rows: &[Vec<String>]) {
    let mut csv = headers
        .iter()
        .map(|h| format!("\"{}\"", h.replace('"', "\"\"")))
        .collect::<Vec<_>>()
        .join(",");
    csv.push('\n');
    for row in rows {
        csv.push_str(
            &row.iter()
                .map(|v| format!("\"{}\"", v.replace('"', "\"\"")))
                .collect::<Vec<_>>()
                .join(","),
        );
        csv.push('\n');
    }

    let Some(win) = web_sys::window() else { return };
    let Some(doc) = win.document() else { return };
    let mut arr = js_sys::Array::new();
    for b in csv.into_bytes() {
        arr.push(&JsValue::from(b));
    }
    let Ok(blob) = web_sys::Blob::new_with_u8_array_sequence(&arr) else {
        return;
    };
    let Ok(url) = web_sys::Url::create_object_url_with_blob(&blob) else {
        return;
    };
    let Ok(a) = doc.create_element("a") else {
        return;
    };
    let _ = a.set_attribute("href", &url);
    let _ = a.set_attribute("download", filename);
    let _ = a.set_attribute("style", "display:none");
    if let Some(body) = doc.body() {
        let _ = body.append_child(&a);
        use wasm_bindgen::JsCast;
        if let Ok(html) = a.clone().dyn_into::<web_sys::HtmlElement>() {
            let _ = html.click();
        }
        let _ = body.remove_child(&a);
    }
    let _ = web_sys::Url::revoke_object_url(&url);
}
