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

//! Shared serde types + format helpers (port lib/utils.ts, lib/date-utils.ts).
//! API trả JSON camelCase (như Prisma client); DB snake_case.

use serde::Deserialize;
use serde_json::Value;
use wasm_bindgen::JsValue;

// ---------- Jobs ----------

#[derive(Clone, Debug, Default, Deserialize)]
pub struct JobCount {
    pub applications: Option<i32>,
}

#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct JobDto {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub department: Option<String>,
    pub status: Option<String>,
    pub salary_min: Option<f64>,
    pub salary_max: Option<f64>,
    pub deadline: Option<String>,
    #[serde(rename = "headcount")]
    pub head_count: Option<i32>,
    pub created_at: Option<String>,
    pub is_featured: Option<bool>,
    #[serde(rename = "_count")]
    pub count: Option<JobCount>,
}

impl JobDto {
    pub fn applications_count(&self) -> i32 {
        self.count
            .as_ref()
            .and_then(|c| c.applications)
            .unwrap_or(0)
    }
}

// ---------- Ứng tuyển (portal/status) ----------

#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PortalJob {
    pub id: String,
    pub title: Option<String>,
    pub department: Option<String>,
    pub status: Option<String>,
}

#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PortalCandidate {
    pub id: String,
    #[serde(rename = "fullName")]
    pub full_name: Option<String>,
    pub email: Option<String>,
    pub phone: Option<String>,
    #[serde(rename = "cvUrl")]
    pub cv_url: Option<String>,
    pub skills: Option<Value>,
}

#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PortalApplication {
    pub id: String,
    pub status: Option<String>,
    pub job: Option<PortalJob>,
    pub candidate: Option<PortalCandidate>,
}

// ---------- Quiz / test ----------

#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Question {
    pub id: String,
    pub text: String,
    pub options: Vec<String>,
}

#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct QuizData {
    pub id: String,
    pub title: String,
    pub description: Option<String>,
    pub duration: Option<f64>,
    #[serde(rename = "questionCount")]
    pub question_count: Option<i32>,
    pub questions: Vec<Question>,
}

/// Kết quả server chấm: PUT /tests/{id}/submit → {score, correct, total}.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct QuizResult {
    pub score: Option<f64>,
    pub correct: Option<i32>,
    pub total: Option<i32>,
}

/// GET /tests/{id} → {id, testUrl, ...}.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct AssessmentTest {
    pub id: String,
    #[serde(rename = "testUrl")]
    pub test_url: Option<String>,
}

/// GET /candidates/check-status?email= → {isVerified}.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct CheckStatus {
    #[serde(rename = "isVerified")]
    pub is_verified: bool,
}

// ---------- Format helpers ----------

/// Format VND kiểu vi-VN (port Intl.NumberFormat('vi-VN')) — 12.500.000₫.
pub fn format_vnd(v: f64) -> String {
    let s = format!("{v:.0}");
    let neg = s.starts_with('-');
    let digits: String = s.chars().filter(|c| c.is_ascii_digit()).collect();
    let mut out = String::new();
    let mut count = 0;
    for ch in digits.chars().rev() {
        if count == 3 {
            out.push('.');
            count = 0;
        }
        count += 1;
        out.push(ch);
    }
    let mut res: String = out.chars().rev().collect();
    res.push('₫');
    if neg {
        res.insert(0, '-');
    }
    res
}

/// formatSalary(salaryMin, salaryMax) — port y hệt utils.ts.
pub fn format_salary(min: Option<f64>, max: Option<f64>) -> String {
    match (min, max) {
        (Some(a), Some(b)) if a > 0.0 && b > 0.0 => {
            format!("{} - {}", format_vnd(a), format_vnd(b))
        }
        (Some(a), None) if a > 0.0 => format_vnd(a),
        (None, Some(b)) if b > 0.0 => format_vnd(b),
        _ => "Thỏa thuận".to_string(),
    }
}

/// formatDate(dateString) — "YYYY-MM-DD..." → "DD/MM/YYYY" (vi-VN); fallback "Không giới hạn".
pub fn format_date(date: Option<String>) -> String {
    let Some(d) = date else {
        return "Không giới hạn".to_string();
    };
    let d = d.trim();
    if d.len() >= 10 {
        let b = d.as_bytes();
        let valid = b[..10].iter().enumerate().all(|(i, c)| match i {
            4 | 7 => *c == b'-',
            _ => c.is_ascii_digit(),
        });
        if valid {
            return format!("{}/{}/{}", &d[8..10], &d[5..7], &d[0..4]);
        }
    }
    "Không giới hạn".to_string()
}

/// Deadline trong 7 ngày tới → hiển thị badge "Gấp" (port jobs/page.tsx).
pub fn is_urgent(deadline: Option<String>) -> bool {
    let Some(d) = deadline else { return false };
    let d = d.trim();
    if d.len() < 10 {
        return false;
    }
    let Ok(y) = d[0..4].parse::<i32>() else {
        return false;
    };
    let Ok(m) = d[5..7].parse::<i32>() else {
        return false;
    };
    let Ok(day) = d[8..10].parse::<i32>() else {
        return false;
    };
    if !(1970..=2100).contains(&y) || !(1..=12).contains(&m) || !(1..=31).contains(&day) {
        return false;
    }
    let dl_ms = js_sys::Date::new_with_year_month_day(y as u32, m - 1, day).get_time();
    let now_ms = js_sys::Date::new(&JsValue::NULL).get_time();
    let diff = dl_ms - now_ms;
    diff > 0.0 && diff < 7.0 * 86_400_000.0
}
