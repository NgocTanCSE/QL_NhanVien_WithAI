from fastapi import FastAPI, HTTPException, Depends, Security, Request
from fastapi.security import APIKeyHeader
from pydantic import BaseModel, field_validator
from datetime import datetime, timedelta
import os
import httpx
import json
import asyncio
import hashlib
import logging
import re
import time

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ai-service")

app = FastAPI(title="HRMind AI Microservice")

RATE_LIMIT_WINDOW = 60
RATE_LIMIT_MAX = 30
rate_limit_store: dict[str, dict] = {}


def check_rate_limit(ip: str) -> bool:
    now = time.time()
    record = rate_limit_store.get(ip)
    if not record or now > record["reset_time"]:
        rate_limit_store[ip] = {"count": 1, "reset_time": now + RATE_LIMIT_WINDOW}
        return True
    if record["count"] >= RATE_LIMIT_MAX:
        return False
    record["count"] += 1
    return True

HF_TOKEN = os.environ.get("HF_TOKEN", "")
HF_MODEL = os.environ.get("HF_MODEL", "Qwen/Qwen2.5-7B-Instruct")
HF_API_URL = "https://router.huggingface.co/v1/chat/completions"
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.0-flash-lite")
AI_SERVICE_KEY = os.environ.get("AI_SERVICE_KEY", "")

api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


async def verify_api_key(api_key: str = Security(api_key_header)):
    if not AI_SERVICE_KEY:
        return
    if api_key != AI_SERVICE_KEY:
        raise HTTPException(status_code=403, detail="Invalid API key")


MAX_RETRIES = 3
RETRY_DELAY_BASE = 1.0
CACHE_TTL_HOURS = 24

MAX_CV_TEXT_LENGTH = 50000
MAX_JD_LENGTH = 30000

cache: dict[str, dict] = {}
cost_tracker: dict[str, dict] = {
    "gemini": {"calls": 0, "tokens": 0, "errors": 0},
    "huggingface": {"calls": 0, "tokens": 0, "errors": 0},
}


class ParseCvRequest(BaseModel):
    cv_text: str

    @field_validator("cv_text")
    @classmethod
    def validate_cv_text(cls, v: str) -> str:
        if len(v) > MAX_CV_TEXT_LENGTH:
            raise ValueError(f"cv_text exceeds maximum length of {MAX_CV_TEXT_LENGTH} characters")
        if re.search(r"<script[\s>]", v, re.IGNORECASE):
            raise ValueError("cv_text contains potentially dangerous content")
        return v


class ScoreMatchRequest(BaseModel):
    job_description: str
    cv_text: str

    @field_validator("job_description")
    @classmethod
    def validate_job_description(cls, v: str) -> str:
        if len(v) > MAX_JD_LENGTH:
            raise ValueError(f"job_description exceeds maximum length of {MAX_JD_LENGTH} characters")
        if re.search(r"<script[\s>]", v, re.IGNORECASE):
            raise ValueError("job_description contains potentially dangerous content")
        return v

    @field_validator("cv_text")
    @classmethod
    def validate_cv_text(cls, v: str) -> str:
        if len(v) > MAX_CV_TEXT_LENGTH:
            raise ValueError(f"cv_text exceeds maximum length of {MAX_CV_TEXT_LENGTH} characters")
        if re.search(r"<script[\s>]", v, re.IGNORECASE):
            raise ValueError("cv_text contains potentially dangerous content")
        return v


class SummarizeCvRequest(BaseModel):
    cv_text: str
    candidate_name: str = ""
    job_title: str = ""

    @field_validator("cv_text")
    @classmethod
    def validate_cv_text(cls, v: str) -> str:
        if len(v) > MAX_CV_TEXT_LENGTH:
            raise ValueError(f"cv_text exceeds maximum length of {MAX_CV_TEXT_LENGTH} characters")
        if re.search(r"<script[\s>]", v, re.IGNORECASE):
            raise ValueError("cv_text contains potentially dangerous content")
        return v





def get_cache_key(prefix: str, text: str) -> str:
    text_hash = hashlib.md5(text.encode()).hexdigest()
    return f"{prefix}:{text_hash}"


def get_from_cache(key: str) -> dict | None:
    if key in cache:
        entry = cache[key]
        if datetime.now() < entry["expires_at"]:
            logger.info(f"Cache hit: {key}")
            return entry["data"]
        else:
            del cache[key]
    return None


def set_cache(key: str, data: dict):
    cache[key] = {
        "data": data,
        "expires_at": datetime.now() + timedelta(hours=CACHE_TTL_HOURS),
    }
    logger.info(f"Cache set: {key}")


def parse_json_response(text: str) -> dict:
    cleaned = text.replace("```json", "").replace("```", "").strip()
    json_start = cleaned.find("{")
    json_end = cleaned.rfind("}")
    if json_start != -1 and json_end != -1:
        return json.loads(cleaned[json_start: json_end + 1])
    return json.loads(cleaned)


async def call_gemini_with_retry(prompt: str) -> dict | None:
    if not GEMINI_API_KEY:
        return None

    for attempt in range(MAX_RETRIES):
        try:
            logger.info(f"Gemini API call attempt {attempt + 1}/{MAX_RETRIES}")
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.3, "maxOutputTokens": 1500}
            }
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(url, json=payload)
                if response.status_code == 200:
                    data = response.json()
                    text = data.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", "")
                    cost_tracker["gemini"]["calls"] += 1
                    logger.info("Gemini API call successful")
                    return parse_json_response(text)
                else:
                    logger.warning(f"Gemini API returned status {response.status_code}")
        except Exception as e:
            logger.error(f"Gemini API error on attempt {attempt + 1}: {str(e)}")
            cost_tracker["gemini"]["errors"] += 1

        if attempt < MAX_RETRIES - 1:
            delay = RETRY_DELAY_BASE * (2 ** attempt)
            await asyncio.sleep(delay)

    return None


async def call_huggingface_with_retry(prompt: str) -> dict | None:
    if not HF_TOKEN:
        logger.warning("HF_TOKEN not configured, skipping HuggingFace")
        return None

    headers = {
        "Authorization": f"Bearer {HF_TOKEN}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": HF_MODEL,
        "messages": [
            {"role": "system", "content": "You are a professional HR assistant. Return ONLY valid JSON."},
            {"role": "user", "content": prompt},
        ],
        "max_tokens": 1500,
        "stream": False,
    }

    for attempt in range(MAX_RETRIES):
        try:
            logger.info(f"HuggingFace API call attempt {attempt + 1}/{MAX_RETRIES}")
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(HF_API_URL, json=payload, headers=headers)
                if response.status_code == 200:
                    result = response.json()
                    text = result.get("choices", [{}])[0].get("message", {}).get("content", "")
                    cost_tracker["huggingface"]["calls"] += 1
                    logger.info("HuggingFace API call successful")
                    return parse_json_response(text)
                else:
                    logger.warning(f"HuggingFace API returned status {response.status_code}")
        except Exception as e:
            logger.error(f"HuggingFace API error on attempt {attempt + 1}: {str(e)}")
            cost_tracker["huggingface"]["errors"] += 1

        if attempt < MAX_RETRIES - 1:
            delay = RETRY_DELAY_BASE * (2 ** attempt)
            await asyncio.sleep(delay)

    logger.error("HuggingFace API failed after all retries")
    return None


async def call_ai_with_fallback(prompt: str) -> dict | None:
    gemini_result = await call_gemini_with_retry(prompt)
    if gemini_result:
        return gemini_result
    
    hf_result = await call_huggingface_with_retry(prompt)
    if hf_result:
        return hf_result
    
    logger.warning("All AI providers failed, returning None")
    return None


@app.post("/parse-cv")
async def parse_cv(request: Request, req: ParseCvRequest, _key: str = Depends(verify_api_key)):
    client_ip = request.client.host if request.client else "unknown"
    if not check_rate_limit(client_ip):
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Try again later.")

    cache_key = get_cache_key("parse_cv", req.cv_text)
    cached = get_from_cache(cache_key)
    if cached:
        return cached

    prompt = f"""Read the following CV text and extract structured information as JSON.
Return ONLY valid JSON with these fields:
- fullName: string
- email: string
- phone: string
- skills: array of strings

CV Text:
---
{req.cv_text}
---
"""
    result = await call_ai_with_fallback(prompt)
    if result:
        set_cache(cache_key, result)
        return result
    
    return {"fullName": "Unknown", "email": "", "phone": "", "skills": []}


@app.post("/score-match")
async def score_match(request: Request, req: ScoreMatchRequest, _key: str = Depends(verify_api_key)):
    client_ip = request.client.host if request.client else "unknown"
    if not check_rate_limit(client_ip):
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Try again later.")

    combined_text = f"{req.job_description}|{req.cv_text}"
    cache_key = get_cache_key("score_match", combined_text)
    cached = get_from_cache(cache_key)
    if cached:
        return cached

    prompt = f"""Evaluate the match between the following Job Description and CV.
Return ONLY valid JSON with these fields:
- score: number (0-100)
- analysis: string (brief analysis in Vietnamese)
- strengths: array of strings
- gaps: array of strings

JOB DESCRIPTION:
{req.job_description}

CV:
{req.cv_text}
"""
    result = await call_ai_with_fallback(prompt)
    if result:
        set_cache(cache_key, result)
        return result
    
    return {"score": 0, "analysis": "AI service temporarily unavailable", "strengths": [], "gaps": []}


@app.post("/summarize-cv")
async def summarize_cv(request: Request, req: SummarizeCvRequest, _key: str = Depends(verify_api_key)):
    client_ip = request.client.host if request.client else "unknown"
    if not check_rate_limit(client_ip):
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Try again later.")

    cache_key = get_cache_key("summarize_cv", f"{req.candidate_name}|{req.job_title}|{req.cv_text[:1000]}")
    cached = get_from_cache(cache_key)
    if cached:
        return cached

    prompt = f"""Bạn là chuyên gia HR với 10 năm kinh nghiệm tuyển dụng.
Hãy phân tích và tóm tắt thông tin từ CV sau để giúp HR đưa ra quyết định nhanh chóng.

THÔNG TIN:
- Tên ứng viên: {req.candidate_name or 'Không rõ'}
- Vị trí ứng tuyển: {req.job_title or 'Không rõ'}
- Nội dung CV:
---
{req.cv_text}
---

YÊU CẦU TRẢ VỀ JSON thuần túy (không markdown, không backtick):
{{
  "summary": "Tóm tắt tổng quan 2-3 câu về ứng viên",
  "experience": ["Công ty A - Vị trí X (Năm - Năm): Mô tả ngắn"],
  "skills": ["Kỹ năng 1", "Kỹ năng 2"],
  "education": ["Trường - Chuyên ngành - Năm tốt nghiệp"],
  "strengths": ["Điểm mạnh 1", "Điểm mạnh 2"],
  "weaknesses": ["Điểm cần cải thiện 1"],
  "interviewQuestions": ["Câu hỏi gợi ý 1", "Câu hỏi gợi ý 2", "Câu hỏi gợi ý 3"],
  "salaryExpectation": "Dự đoán mức lương mong muốn hoặc 'Không có thông tin'",
  "overallRating": 3
}}

Lưu ý: "overallRating" PHẢI là một số từ 1-5 (1 = Yếu, 5 = Xuất sắc).
"""
    result = await call_ai_with_fallback(prompt)
    if result:
        set_cache(cache_key, result)
        return result

    return {
        "summary": "Dữ liệu đang được xử lý. Vui lòng xem CV trực tiếp để biết thêm chi tiết.",
        "experience": [],
        "skills": [],
        "education": [],
        "strengths": [],
        "weaknesses": [],
        "interviewQuestions": ["Hãy kể về dự án tâm đắc nhất của bạn?", "Tại sao bạn chọn công ty chúng tôi?"],
        "salaryExpectation": "Thỏa thuận",
        "overallRating": 3,
    }


@app.get("/healthz")
async def healthz():
    return {
        "status": "ok",
        "hf_configured": bool(HF_TOKEN),
        "gemini_configured": bool(GEMINI_API_KEY),
        "cache_size": len(cache),
        "cost_tracker": cost_tracker,
    }


@app.get("/metrics")
async def metrics():
    return {
        "cache_size": len(cache),
        "cost_tracker": cost_tracker,
        "uptime": datetime.now().isoformat(),
    }
