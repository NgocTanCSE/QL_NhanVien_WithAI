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

//! AI module — port 4 endpoint từ `apps/backend/src/modules/ai/*` (R2-A2).
//! Path/envelope/roles giữ nguyên contract (docs/rust/api-contract.md).
//!
//! DEVIATION:
//! - Không gọi AI microservice FastAPI trước; Rust gọi Gemini trực tiếp
//!   (Gemini-only).
//! - POST /ai/bulk-cv chỉ sinh uuid job id, KHÔNG có worker (bullmq/redis ở TS).

use std::time::Duration;

use axum::extract::{OriginalUri, State};
use axum::http::StatusCode;
use axum::routing::post;
use axum::{Json, Router};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/ai/parse-cv", post(parse_cv))
        .route("/ai/summarize-cv", post(summarize_cv))
        .route("/ai/score-match", post(score_match))
        .route("/ai/bulk-cv", post(bulk_cv))
}

/// AppError với status tùy chọn (không thêm constructor vào error.rs).
fn err(status: StatusCode, message: impl Into<String>) -> AppError {
    AppError {
        status,
        message: message.into(),
    }
}

/// (model, api_key) từ env. Thiếu/placeholder key → None.
/// Model: env GEMINI_MODEL, mặc định gemini-2.0-flash-lite (giống TS).
fn gemini_config() -> Option<(String, String)> {
    let api_key = std::env::var("GEMINI_API_KEY").ok()?;
    if api_key.is_empty() || api_key == "PASTE_YOUR_GEMINI_API_KEY_HERE" {
        return None;
    }
    let model = std::env::var("GEMINI_MODEL")
        .ok()
        .filter(|m| !m.is_empty())
        .unwrap_or_else(|| "gemini-2.0-flash-lite".to_string());
    Some((model, api_key))
}

/// Cắt đoạn JSON con từ text model: strip ```json fences, lấy từ '{' đầu
/// tiên đến '}' cuối cùng (giống parse_json_response của ai-service/main.py).
fn extract_json(text: &str) -> Result<Value, String> {
    let clean = text
        .replace("```json", "")
        .replace("```", "")
        .trim()
        .to_string();
    match (clean.find('{'), clean.rfind('}')) {
        (Some(s), Some(e)) if e > s => {
            serde_json::from_str(&clean[s..=e]).map_err(|e| format!("JSON parse lỗi: {e}: {clean}"))
        }
        _ => serde_json::from_str(&clean).map_err(|e| format!("JSON parse lỗi: {e}: {clean}")),
    }
}

/// Gọi Gemini generateContent (v1beta) với prompt text thuần.
/// Pattern lấy từ `gemini_score_match` (applications.rs); thêm timeout 60s
/// (khớp timeout 60000 của TS). Lỗi request/response/JSON → AppError 502;
/// caller quyết định có fallback hay không.
async fn gemini_generate(prompt: &str, model: &str, api_key: &str) -> Result<Value, AppError> {
    let body = json!({
        "contents": [{ "parts": [{ "text": prompt }] }]
    });
    let url = format!(
        "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    );
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(60))
        .build()
        .map_err(|e| err(StatusCode::BAD_GATEWAY, format!("Gemini client lỗi: {e}")))?;
    let resp = client
        .post(&url)
        .json(&body)
        .send()
        .await
        .map_err(|e| err(StatusCode::BAD_GATEWAY, format!("Gemini request lỗi: {e}")))?;
    let resp = resp
        .error_for_status()
        .map_err(|e| err(StatusCode::BAD_GATEWAY, format!("Gemini API lỗi: {e}")))?;
    let resp_json: Value = resp.json().await.map_err(|e| {
        err(
            StatusCode::BAD_GATEWAY,
            format!("Gemini response parse lỗi: {e}"),
        )
    })?;
    let text = resp_json["candidates"][0]["content"]["parts"][0]["text"]
        .as_str()
        .ok_or_else(|| err(StatusCode::BAD_GATEWAY, "Gemini response thiếu text"))?
        .to_string();
    extract_json(&text).map_err(|e| {
        err(
            StatusCode::BAD_GATEWAY,
            format!("Gemini trả về không phải JSON: {e}"),
        )
    })
}

// ---------------------------------------------------------------------
// Prompt builders (port từ ai.service.ts — viết thành hàm riêng để test)
// ---------------------------------------------------------------------

/// Prompt parseCv (ai.service.ts).
fn parse_cv_prompt(cv_text: &str) -> String {
    format!(
        "Bạn là trợ lý HR. Hãy đọc nội dung CV sau và trích xuất thông tin dưới dạng JSON thuần túy (không markdown).\n\
         Format trả về: {{ \"fullName\": \"\", \"email\": \"\", \"phone\": \"\", \"skills\": [] }}\n\
         \n\
         Nội dung CV:\n\
         ---\n\
         {cv_text}\n\
         ---"
    )
}

/// Prompt scoreMatch (ai.service.ts) — nhánh text.
fn score_match_prompt(job_description: &str, cv_text: &str) -> String {
    format!(
        "Bạn là chuyên gia tuyển dụng. Hãy đánh giá mức độ phù hợp giữa Job Description và CV sau.\n\
         Trả về dưới dạng JSON thuần túy (không markdown).\n\
         Format: {{ \"score\": 0-100, \"analysis\": \"Phân tích ngắn\", \"strengths\": [], \"gaps\": [] }}\n\
         \n\
         JOB DESCRIPTION:\n\
         {job_description}\n\
         \n\
         CV ỨNG VIÊN:\n\
         {cv_text}"
    )
}

/// Prompt summarizeCvForHR (ai.service.ts) — text-only (không multimodal PDF).
fn summarize_cv_prompt(dto: &SummarizeCvDto) -> String {
    let mut context = format!(
        "Tên ứng viên: {}\nVị trí ứng tuyển: {}",
        dto.candidate_name.as_deref().unwrap_or("Không rõ"),
        dto.job_title.as_deref().unwrap_or("Không rõ"),
    );
    if let Some(jd) = &dto.job_description {
        context.push_str(&format!("\nMÔ TẢ CÔNG VIỆC:\n{jd}"));
    }
    if let Some(raw) = dto.raw_text.as_deref().filter(|t| !t.trim().is_empty()) {
        context.push_str(&format!("\nNội dung CV (text):\n{raw}"));
    } else if let Some(url) = dto.cv_url.as_deref().filter(|u| !u.trim().is_empty()) {
        if !url.starts_with("database://") {
            context.push_str(&format!("\nCV URL: {url}"));
        }
    }
    format!(
        "Bạn là chuyên gia HR với 10 năm kinh nghiệm tuyển dụng.\n\
         Hãy phân tích và tóm tắt thông tin từ tài liệu CV đính kèm hoặc thông tin dưới đây để giúp HR đưa ra quyết định nhanh chóng.\n\
         \n\
         THÔNG TIN CỐ ĐỊNH:\n\
         {context}\n\
         \n\
         YÊU CẦU TRẢ VỀ:\n\
         Hãy trả về JSON thuần túy (không có markdown, không có backtick) theo đúng format sau:\n\
         {{\n\
           \"summary\": \"Tóm tắt tổng quan 2-3 câu về ứng viên\",\n\
           \"experience\": [\"Công ty A - Vị trí X (Năm - Năm): Mô tả ngắn\", ...],\n\
           \"skills\": [\"Kỹ năng 1\", \"Kỹ năng 2\", ...],\n\
           \"education\": [\"Trường - Chuyên ngành - Năm tốt nghiệp\"],\n\
           \"strengths\": [\"Điểm mạnh 1\", \"Điểm mạnh 2\", ...],\n\
           \"weaknesses\": [\"Điểm cần cải thiện 1\", ...],\n\
           \"interviewQuestions\": [\"Câu hỏi gợi ý 1\", \"Câu hỏi gợi ý 2\", \"Câu hỏi gợi ý 3\"],\n\
           \"salaryExpectation\": \"Dự đoán mức lương mong muốn hoặc 'Không có thông tin'\",\n\
           \"overallRating\": 3\n\
         }}\n\
         \n\
         Lưu ý: \"overallRating\" PHẢI là một số từ 1-5 (1 = Yếu, 5 = Xuất sắc)."
    )
}

// ---------------------------------------------------------------------
// DTO (port dto/ai.dto.ts + dto/bulk-cv.dto.ts — camelCase giống TS)
// ---------------------------------------------------------------------

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ParseCvDto {
    cv_text: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ScoreMatchDto {
    job_description: String,
    cv_text: String,
}

#[derive(Deserialize, Default)]
#[serde(rename_all = "camelCase")]
struct SummarizeCvDto {
    cv_url: Option<String>,
    candidate_name: Option<String>,
    job_title: Option<String>,
    raw_text: Option<String>,
    job_description: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
#[allow(dead_code)]
struct BulkJobDto {
    cv_text: String,
    job_description: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct BulkCvDto {
    jobs: Vec<BulkJobDto>,
}

// ---------------------------------------------------------------------
// POST /ai/parse-cv (ADMIN/HR) — {cvText} → {fullName,email,phone,skills}
// ---------------------------------------------------------------------

async fn parse_cv(
    State(_state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<ParseCvDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let Some((model, api_key)) = gemini_config() else {
        return Err(err(StatusCode::SERVICE_UNAVAILABLE, "AI chua cau hinh"));
    };
    // TS: AI lỗi → trả struct rỗng, KHÔNG throw.
    let parsed = match gemini_generate(&parse_cv_prompt(&dto.cv_text), &model, &api_key).await {
        Ok(v) => v,
        Err(e) => {
            println!("[AI] parse-cv Gemini lỗi: {}", e.message);
            json!({ "fullName": "Unknown", "email": "", "phone": "", "skills": [] })
        }
    };
    // Bảo đảm shape đúng contract ngay cả khi model thiếu key nào đó.
    Ok(ok(
        &uri.to_string(),
        json!({
            "fullName": parsed["fullName"].as_str().unwrap_or("Unknown"),
            "email": parsed["email"].as_str().unwrap_or(""),
            "phone": parsed["phone"].as_str().unwrap_or(""),
            "skills": parsed["skills"].as_array().cloned().unwrap_or_default(),
        }),
    ))
}

// ---------------------------------------------------------------------
// POST /ai/score-match (ADMIN/HR) — {jobDescription,cvText}
// → {score,analysis,strengths,gaps}
// ---------------------------------------------------------------------

async fn score_match(
    State(_state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<ScoreMatchDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    // TS: không có text → score 0 kèm lý do (không gọi AI).
    if dto.cv_text.trim().is_empty() {
        return Ok(ok(
            &uri.to_string(),
            json!({
                "score": 0,
                "analysis": "Lỗi: không đọc được nội dung CV để chấm điểm",
                "strengths": [],
                "gaps": [],
            }),
        ));
    }
    let Some((model, api_key)) = gemini_config() else {
        return Err(err(StatusCode::SERVICE_UNAVAILABLE, "AI chua cau hinh"));
    };
    // TS: AI lỗi → fallback {score:0, analysis:'Lỗi AI phân tích',...}.
    let parsed = match gemini_generate(
        &score_match_prompt(&dto.job_description, &dto.cv_text),
        &model,
        &api_key,
    )
    .await
    {
        Ok(v) => v,
        Err(e) => {
            println!("[AI] score-match Gemini lỗi: {}", e.message);
            json!({
                "score": 0,
                "analysis": "Lỗi AI phân tích",
                "strengths": [],
                "gaps": [],
            })
        }
    };
    Ok(ok(
        &uri.to_string(),
        json!({
            "score": parsed["score"].as_f64().unwrap_or(0.0),
            "analysis": parsed["analysis"].as_str().unwrap_or(""),
            "strengths": parsed["strengths"].as_array().cloned().unwrap_or_default(),
            "gaps": parsed["gaps"].as_array().cloned().unwrap_or_default(),
        }),
    ))
}

// ---------------------------------------------------------------------
// POST /ai/summarize-cv (ADMIN/HR) — {cvUrl?,candidateName?,jobTitle?,
//   rawText?,jobDescription?} → summary JSON (port summarizeCvForHR)
// ---------------------------------------------------------------------

async fn summarize_cv(
    State(_state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<SummarizeCvDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    // TS: không có bất kỳ nội dung CV nào → BadRequest 400.
    let has_cv_content = dto
        .raw_text
        .as_deref()
        .map(|t| !t.trim().is_empty())
        .unwrap_or(false)
        || dto
            .cv_url
            .as_deref()
            .map(|u| !u.trim().is_empty())
            .unwrap_or(false);
    if !has_cv_content {
        return Err(AppError::bad_request(
            "Không đọc được nội dung CV. Vui lòng thử lại với file CV hợp lệ.",
        ));
    }
    let Some((model, api_key)) = gemini_config() else {
        return Err(err(StatusCode::SERVICE_UNAVAILABLE, "AI chua cau hinh"));
    };
    // Lỗi Gemini → 502 (không dùng fallback response như TS — deviation).
    let parsed = gemini_generate(&summarize_cv_prompt(&dto), &model, &api_key).await?;
    Ok(ok(&uri.to_string(), parsed))
}

// ---------------------------------------------------------------------
// POST /ai/bulk-cv (ADMIN/HR) — {jobs:[{cvText,jobDescription}]}
// → {queuedJobIds:[uuid,...]}
// ---------------------------------------------------------------------

async fn bulk_cv(
    State(_state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<BulkCvDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    // DEVIATION: không worker/bullmq/redis — chỉ sinh UUIDv4 làm job id
    // (TS enqueue vào queue và worker xử lý async).
    let ids: Vec<String> = (0..dto.jobs.len())
        .map(|_| uuid::Uuid::new_v4().to_string())
        .collect();
    Ok(ok(&uri.to_string(), json!({ "queuedJobIds": ids })))
}

// ---------------------------------------------------------------------
// Tests (pure helpers — không gọi network)
// ---------------------------------------------------------------------

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn extract_json_strips_fences() {
        let v = extract_json("```json\n{\"fullName\":\"Nguyen Van A\"}\n```").unwrap();
        assert_eq!(v["fullName"], "Nguyen Van A");
    }

    #[test]
    fn extract_json_extracts_object_from_noise() {
        let v = extract_json("Dưới đây là JSON:\n{\"a\":1}\nNhé").unwrap();
        assert_eq!(v["a"], 1);
    }

    #[test]
    fn extract_json_rejects_garbage() {
        assert!(extract_json("không có json").is_err());
        assert!(extract_json("").is_err());
    }

    #[test]
    fn parse_cv_prompt_includes_cv_text() {
        let p = parse_cv_prompt("NAME: A\nEMAIL: a@x.com");
        assert!(p.contains("a@x.com"));
        assert!(p.contains("\"fullName\""));
        assert!(p.contains("---"));
    }

    #[test]
    fn score_match_prompt_includes_jd_and_cv() {
        let p = score_match_prompt("Senior Rust", "5 năm Rust");
        assert!(p.contains("Senior Rust"));
        assert!(p.contains("5 năm Rust"));
        assert!(p.contains("\"score\": 0-100"));
    }

    #[test]
    fn summarize_prompt_includes_context_and_format() {
        let dto = SummarizeCvDto {
            candidate_name: Some("A".into()),
            job_title: Some("Dev".into()),
            raw_text: Some("Rust dev".into()),
            cv_url: None,
            job_description: None,
        };
        let p = summarize_cv_prompt(&dto);
        assert!(p.contains("Rust dev"));
        assert!(p.contains("overallRating"));
        assert!(p.contains("THÔNG TIN CỐ ĐỊNH"));
    }

    #[test]
    fn summarize_prompt_skips_database_url_content() {
        let dto = SummarizeCvDto {
            candidate_name: None,
            job_title: None,
            raw_text: None,
            cv_url: Some("database://cv.pdf".into()),
            job_description: None,
        };
        let p = summarize_cv_prompt(&dto);
        assert!(!p.contains("CV URL: database://"));
    }

    #[test]
    fn bulk_job_ids_are_uuid_v4() {
        for _ in 0..10 {
            let id = uuid::Uuid::new_v4().to_string();
            assert_eq!(id.len(), 36);
            assert_eq!(id.as_bytes()[14], b'4'); // version 4
        }
    }
}
