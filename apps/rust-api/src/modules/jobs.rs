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

//! Jobs module — port 8 endpoint từ `apps/backend/src/modules/jobs/*` (R2-A1).
//! Path/envelope/roles giữ nguyên contract (docs/rust/api-contract.md).
//!
//! SQL rules (plan-rust §2/Quy tắc): enum PG cast `::text` khi SELECT và
//! `$n::text::"JobStatus"` khi INSERT/UPDATE; DECIMAL SELECT `::float8`.

use axum::extract::{OriginalUri, Path, Query, State};
use axum::routing::{delete, get, post, put};
use axum::{Json, Router};
use chrono::{NaiveDateTime, Utc};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::db::models::enums::{JOB_STATUS_CLOSED, JOB_STATUS_DRAFT, JOB_STATUS_OPEN};
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

/// Format timestamp kiểu JS `Date.toISOString()` (UTC): 2026-12-03T10:00:00.000Z.
fn iso(dt: &NaiveDateTime) -> String {
    dt.format("%Y-%m-%dT%H:%M:%S%.3fZ").to_string()
}

const MAX_SALARY_VALUE: f64 = 999_999_999_999.99;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/jobs/public", get(find_public))
        .route("/jobs/public/{id}", get(find_public_one))
        .route("/jobs", get(find_all))
        .route("/jobs", post(create))
        .route("/jobs/{id}", get(find_one))
        .route("/jobs/{id}", put(update))
        .route("/jobs/{id}/clone", post(clone_job))
        .route("/jobs/{id}", delete(remove))
}

/// SELECT job theo id (SQL tĩnh — JOB_COLUMNS + WHERE).
const JOB_BY_ID: &str = "\
SELECT jp.id, jp.title, jp.description,
jp.salary_min::float8 AS salary_min, jp.salary_max::float8 AS salary_max,
jp.department, jp.headcount, jp.status::text AS status, jp.is_featured,
jp.public_link, jp.deadline, jp.created_by_id, jp.deleted_at,
jp.created_at, jp.updated_at
FROM job_postings jp WHERE jp.id = $1";

#[derive(sqlx::FromRow)]
struct JobRow {
    id: String,
    title: String,
    description: String,
    salary_min: Option<f64>,
    salary_max: Option<f64>,
    department: String,
    headcount: i32,
    status: String,
    is_featured: bool,
    public_link: Option<String>,
    deadline: Option<NaiveDateTime>,
    created_by_id: String,
    deleted_at: Option<NaiveDateTime>,
    created_at: NaiveDateTime,
    updated_at: NaiveDateTime,
}

/// Dòng list HR: JOB_COLUMNS + hired_count (subquery) + created_by_email (LEFT JOIN users).
#[derive(sqlx::FromRow)]
struct JobListRow {
    id: String,
    title: String,
    description: String,
    salary_min: Option<f64>,
    salary_max: Option<f64>,
    department: String,
    headcount: i32,
    status: String,
    is_featured: bool,
    public_link: Option<String>,
    deadline: Option<NaiveDateTime>,
    created_by_id: String,
    deleted_at: Option<NaiveDateTime>,
    created_at: NaiveDateTime,
    updated_at: NaiveDateTime,
    hired_count: i64,
    created_by_email: String,
}

impl JobListRow {
    fn hired_count_json(&self) -> Value {
        json!({
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "salaryMin": self.salary_min,
            "salaryMax": self.salary_max,
            "department": self.department,
            "headcount": self.headcount,
            "status": self.status,
            "isFeatured": self.is_featured,
            "publicLink": self.public_link,
            "deadline": self.deadline.map(|d| iso(&d)),
            "createdById": self.created_by_id,
            "deletedAt": self.deleted_at.map(|d| iso(&d)),
            "createdAt": iso(&self.created_at),
            "updatedAt": iso(&self.updated_at),
            "createdBy": { "id": self.created_by_id, "email": self.created_by_email },
            "hiredCount": self.hired_count,
        })
    }
}

fn job_json(j: &JobRow) -> Value {
    json!({
        "id": j.id,
        "title": j.title,
        "description": j.description,
        "salaryMin": j.salary_min,
        "salaryMax": j.salary_max,
        "department": j.department,
        "headcount": j.headcount,
        "status": j.status,
        "isFeatured": j.is_featured,
        "publicLink": j.public_link,
        "deadline": j.deadline.map(|d| iso(&d)),
        "createdById": j.created_by_id,
        "deletedAt": j.deleted_at.map(|d| iso(&d)),
        "createdAt": iso(&j.created_at),
        "updatedAt": iso(&j.updated_at),
    })
}

/// Audit log best-effort (port audit.service.ts — không làm fail request).
async fn audit(
    state: &AppState,
    user_id: Option<&str>,
    action: &str,
    entity: &str,
    entity_id: &str,
    details: Value,
) {
    let _ = sqlx::query(
        "INSERT INTO audit_logs (id, user_id, action, entity, entity_id, details, created_at) \
         VALUES ($1,$2,$3,$4,$5,$6,$7)",
    )
    .bind(uuid::Uuid::new_v4().to_string())
    .bind(user_id)
    .bind(action)
    .bind(entity)
    .bind(entity_id)
    .bind(sqlx::types::Json(details))
    .bind(Utc::now().naive_utc())
    .execute(&state.db)
    .await;
}

async fn find_public(
    State(state): State<AppState>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let rows: Vec<(
        String,
        String,
        Option<f64>,
        Option<f64>,
        String,
        Option<NaiveDateTime>,
        i32,
        i64,
    )> = sqlx::query_as(
        "SELECT jp.id, jp.title, jp.salary_min::float8, jp.salary_max::float8, \
             jp.department, jp.deadline, jp.headcount, \
             (SELECT count(*) FROM applications WHERE job_id = jp.id) \
             FROM job_postings jp \
             WHERE (jp.status = 'OPEN') AND (jp.deadline IS NULL OR jp.deadline >= now()) \
             ORDER BY jp.created_at DESC",
    )
    .fetch_all(&state.db)
    .await?;
    let data: Vec<Value> = rows
        .into_iter()
        .map(
            |(id, title, salary_min, salary_max, department, deadline, headcount, app_count)| {
                json!({
                    "id": id,
                    "title": title,
                    "salaryMin": salary_min,
                    "salaryMax": salary_max,
                    "department": department,
                    "deadline": deadline.map(|d| iso(&d)),
                    "headcount": headcount,
                    "_count": { "applications": app_count },
                })
            },
        )
        .collect();
    Ok(ok(&uri.to_string(), data))
}

async fn find_public_one(
    State(state): State<AppState>,
    OriginalUri(uri): OriginalUri,
    Path(id): Path<String>,
) -> Result<Json<Value>, AppError> {
    let row: Option<(
        String, String, String, Option<f64>, Option<f64>, String, Option<NaiveDateTime>,
        i32, i64,
    )> = sqlx::query_as(
        "SELECT jp.id, jp.title, jp.description, jp.salary_min::float8, jp.salary_max::float8, \
         jp.department, jp.deadline, jp.headcount, \
         (SELECT count(*) FROM applications WHERE job_id = jp.id) \
         FROM job_postings jp \
         WHERE jp.id = $1 AND (jp.status = 'OPEN') AND (jp.deadline IS NULL OR jp.deadline >= now())",
    )
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    let Some((
        id,
        title,
        description,
        salary_min,
        salary_max,
        department,
        deadline,
        headcount,
        app_count,
    )) = row
    else {
        return Err(AppError::not_found(
            "Tin tuyển dụng không tồn tại hoặc đã đóng",
        ));
    };
    Ok(ok(
        &uri.to_string(),
        json!({
            "id": id,
            "title": title,
            "description": description,
            "salaryMin": salary_min,
            "salaryMax": salary_max,
            "department": department,
            "deadline": deadline.map(|d| iso(&d)),
            "headcount": headcount,
            "_count": { "applications": app_count },
        }),
    ))
}

#[derive(Deserialize, Default)]
struct JobQuery {
    status: Option<String>,
    page: Option<i64>,
    limit: Option<i64>,
}

async fn find_all(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Query(q): Query<JobQuery>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let page = q.page.unwrap_or(1).max(1);
    let limit = q.limit.unwrap_or(20).clamp(1, 100);
    let offset = (page - 1) * limit;

    let rows: Vec<JobListRow> = sqlx::query_as(
        "SELECT jp.id, jp.title, jp.description, jp.salary_min::float8 AS salary_min,
         jp.salary_max::float8 AS salary_max,
         jp.department, jp.headcount, jp.status::text AS status, jp.is_featured, jp.public_link,
         jp.deadline, jp.created_by_id, jp.deleted_at, jp.created_at, jp.updated_at,
         (SELECT count(*) FROM applications a \
           JOIN offers o ON o.application_id = a.id \
           WHERE o.status = 'ACCEPTED' AND a.job_id = jp.id) AS hired_count, \
         cb.email AS created_by_email \
         FROM job_postings jp \
         LEFT JOIN users cb ON cb.id = jp.created_by_id \
         WHERE ($1::text IS NULL OR jp.status = $1::text::\"JobStatus\") \
         ORDER BY jp.created_at DESC \
         LIMIT $2 OFFSET $3",
    )
    .bind(q.status)
    .bind(limit)
    .bind(offset)
    .fetch_all(&state.db)
    .await?;
    let data: Vec<Value> = rows.iter().map(JobListRow::hired_count_json).collect();
    Ok(ok(&uri.to_string(), data))
}

async fn find_one(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Path(id): Path<String>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let row: Option<JobRow> = sqlx::query_as(JOB_BY_ID)
        .bind(&id)
        .fetch_optional(&state.db)
        .await?;
    let job = row.ok_or_else(|| AppError::not_found("Tin tuyển dụng không tồnại"))?;
    let count: (i64,) = sqlx::query_as("SELECT count(*) FROM applications WHERE job_id = $1")
        .bind(&id)
        .fetch_one(&state.db)
        .await?;
    let mut v = job_json(&job);
    v["_count"] = json!({ "applications": count.0 });
    Ok(ok(&uri.to_string(), v))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CreateJobDto {
    title: String,
    department: String,
    #[serde(default, alias = "salary_min")]
    salary_min: Option<f64>,
    #[serde(default, alias = "salary_max")]
    salary_max: Option<f64>,
    headcount: Option<i32>,
    deadline: Option<String>,
    description: String,
    status: Option<String>,
    #[serde(default, alias = "is_featured")]
    is_featured: Option<bool>,
}

fn contains_script_tag(s: &str) -> bool {
    let lower = s.to_lowercase();
    lower.contains("<script")
        && lower.split("<script").nth(1).is_some_and(|rest| {
            rest.starts_with('>')
                || rest.starts_with(' ')
                || rest.starts_with('\t')
                || rest.starts_with('\n')
                || rest.starts_with('\r')
        })
}

fn validate_salaries(salary_min: Option<f64>, salary_max: Option<f64>) -> Result<(), AppError> {
    if let Some(min) = salary_min {
        if min > MAX_SALARY_VALUE {
            return Err(AppError::bad_request(format!(
                "Lương tối thiểu không được vượt quá {} VNĐ",
                MAX_SALARY_VALUE
            )));
        }
    }
    if let Some(max) = salary_max {
        if max > MAX_SALARY_VALUE {
            return Err(AppError::bad_request(format!(
                "Lương tối đa không được vượt quá {} VNĐ",
                MAX_SALARY_VALUE
            )));
        }
    }
    if salary_min.is_some() && salary_max.is_some() {
        if let (Some(min), Some(max)) = (salary_min, salary_max) {
            if min > max {
                return Err(AppError::bad_request(
                    "Lương tối thiểu không được lớn hơn lương tối đa",
                ));
            }
        }
    }
    Ok(())
}

fn parse_deadline(raw: Option<&str>) -> Result<Option<chrono::NaiveDateTime>, AppError> {
    let Some(raw) = raw.filter(|s| !s.is_empty()) else {
        return Ok(None);
    };
    let date = chrono::NaiveDate::parse_from_str(raw, "%Y-%m-%d")
        .map_err(|_| AppError::bad_request("Định dạng deadline không hợp lệ (yyyy-mm-dd)"))?;
    Ok(Some(date.and_hms_opt(0, 0, 0).unwrap()))
}

async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<CreateJobDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    if dto.title.trim().is_empty() || dto.department.trim().is_empty() {
        return Err(AppError::bad_request(
            "Title và department không được để trống",
        ));
    }
    if contains_script_tag(&dto.description) {
        return Err(AppError::bad_request(
            "Content contains potentially dangerous script tags",
        ));
    }
    let status = dto
        .status
        .clone()
        .unwrap_or_else(|| JOB_STATUS_OPEN.to_string());
    if ![JOB_STATUS_DRAFT, JOB_STATUS_OPEN, JOB_STATUS_CLOSED].contains(&status.as_str()) {
        return Err(AppError::bad_request(format!(
            "Status must be one of: {JOB_STATUS_DRAFT}, {JOB_STATUS_OPEN}, {JOB_STATUS_CLOSED}"
        )));
    }
    if let Some(h) = dto.headcount {
        if h < 1 {
            return Err(AppError::bad_request("Headcount phải >= 1"));
        }
    }
    validate_salaries(dto.salary_min, dto.salary_max)?;
    let deadline = parse_deadline(dto.deadline.as_deref())?;

    let id = uuid::Uuid::new_v4().to_string();
    let now = Utc::now().naive_utc();
    let salary_min = dto.salary_min.filter(|v| *v > 0.0);
    let salary_max = dto.salary_max.filter(|v| *v > 0.0);
    let row: JobRow = sqlx::query_as(
        "INSERT INTO job_postings \
         (id, title, description, salary_min, salary_max, department, headcount, status, \
          is_featured, public_link, deadline, created_by_id, created_at, updated_at) \
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::text::\"JobStatus\",$9,NULL,$10,$11,$12,$12) \
         RETURNING id, title, description, salary_min::float8 AS salary_min, \
         salary_max::float8 AS salary_max, department, headcount, status::text AS status, \
         is_featured, public_link, deadline, created_by_id, deleted_at, created_at, updated_at",
    )
    .bind(&id)
    .bind(&dto.title)
    .bind(&dto.description)
    .bind(salary_min)
    .bind(salary_max)
    .bind(&dto.department)
    .bind(dto.headcount.unwrap_or(1))
    .bind(&status)
    .bind(dto.is_featured.unwrap_or(false))
    .bind(deadline)
    .bind(&user.id)
    .bind(now)
    .fetch_one(&state.db)
    .await?;

    // Sinh public link ngay sau khi tạo (jobs.service.ts: create).
    let public_link = format!("{}/jobs/{}", state.config.frontend_url, id);
    sqlx::query("UPDATE job_postings SET public_link = $1, updated_at = $2 WHERE id = $3")
        .bind(&public_link)
        .bind(Utc::now().naive_utc())
        .bind(&id)
        .execute(&state.db)
        .await?;

    audit(
        &state,
        Some(&user.id),
        "JOB_CREATED",
        "JobPosting",
        &id,
        json!({ "title": row.title, "department": row.department }),
    )
    .await;

    Ok(ok(&uri.to_string(), job_json(&row)))
}

#[derive(Deserialize, Default)]
#[serde(rename_all = "camelCase")]
struct UpdateJobDto {
    #[serde(default)]
    title: Option<String>,
    #[serde(default)]
    department: Option<String>,
    #[serde(default, alias = "salary_min")]
    salary_min: Option<Option<f64>>,
    #[serde(default, alias = "salary_max")]
    salary_max: Option<Option<f64>>,
    #[serde(default)]
    headcount: Option<Option<i32>>,
    #[serde(default)]
    deadline: Option<Option<String>>,
    #[serde(default)]
    description: Option<String>,
    #[serde(default)]
    status: Option<String>,
    #[serde(default, alias = "is_featured")]
    is_featured: Option<bool>,
}

async fn update(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Path(id): Path<String>,
    Json(dto): Json<UpdateJobDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    // TS: await this.findOne(id) trước → 404 khi không tồn tại.
    let cur: Option<JobRow> = sqlx::query_as(JOB_BY_ID)
        .bind(&id)
        .fetch_optional(&state.db)
        .await?;
    let cur = cur.ok_or_else(|| AppError::not_found("Tin tuyển dụng không tồnại"))?;

    if let Some(desc) = &dto.description {
        if contains_script_tag(desc) {
            return Err(AppError::bad_request(
                "Content contains potentially dangerous script tags",
            ));
        }
    }
    // Merge: chỉ thay đổi các field client gửi (TS spread data qua Prisma).
    // TS: `data.salaryMin ? Number(data.salaryMin) : null` → 0/falsy thành null.
    let JobRow {
        id,
        title: cur_title,
        department: cur_dept,
        description: cur_desc,
        salary_min: cur_sm,
        salary_max: cur_sx,
        headcount: cur_hc,
        status: cur_status,
        is_featured,
        public_link,
        deadline: cur_dl,
        created_by_id,
        deleted_at,
        created_at,
        ..
    } = cur;
    let title = dto.title.unwrap_or(cur_title);
    let department = dto.department.unwrap_or(cur_dept);
    let description = dto.description.unwrap_or(cur_desc);
    let salary_min = match dto.salary_min {
        Some(inner) => inner.filter(|v| *v > 0.0),
        None => cur_sm,
    };
    let salary_max = match dto.salary_max {
        Some(inner) => inner.filter(|v| *v > 0.0),
        None => cur_sx,
    };
    let headcount = match dto.headcount {
        Some(inner) => inner.filter(|h| *h > 0).unwrap_or(1),
        None => cur_hc,
    };
    let status = dto.status.unwrap_or(cur_status);
    let is_featured = dto.is_featured.unwrap_or(is_featured);
    if headcount < 1 {
        return Err(AppError::bad_request("Headcount phải >= 1"));
    }
    if ![JOB_STATUS_DRAFT, JOB_STATUS_OPEN, JOB_STATUS_CLOSED].contains(&status.as_str()) {
        return Err(AppError::bad_request(format!(
            "Status must be one of: {JOB_STATUS_DRAFT}, {JOB_STATUS_OPEN}, {JOB_STATUS_CLOSED}"
        )));
    }
    // TS: `data.deadline ? new Date(data.deadline) : null` khi key có mặt.
    let deadline = match dto.deadline {
        Some(Some(raw)) => parse_deadline(Some(&raw))?,
        Some(None) => None,
        None => cur_dl,
    };
    validate_salaries(salary_min, salary_max)?;

    let now = Utc::now().naive_utc();
    sqlx::query(
        "UPDATE job_postings SET title = $1, description = $2, salary_min = $3, \
         salary_max = $4, department = $5, headcount = $6, status = $7::text::\"JobStatus\", \
         is_featured = $8, deadline = $9, updated_at = $10 WHERE id = $11",
    )
    .bind(&title)
    .bind(&description)
    .bind(salary_min)
    .bind(salary_max)
    .bind(&department)
    .bind(headcount)
    .bind(&status)
    .bind(is_featured)
    .bind(deadline)
    .bind(now)
    .bind(&id)
    .execute(&state.db)
    .await?;

    audit(
        &state,
        None,
        "JOB_UPDATED",
        "JobPosting",
        &id,
        json!({ "id": id, "title": title }),
    )
    .await;

    let row = JobRow {
        id,
        title,
        department,
        description,
        salary_min,
        salary_max,
        headcount,
        status,
        is_featured,
        public_link,
        deadline,
        created_by_id,
        deleted_at,
        created_at,
        updated_at: now,
    };
    Ok(ok(&uri.to_string(), job_json(&row)))
}

async fn clone_job(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Path(id): Path<String>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let original: Option<JobRow> = sqlx::query_as(JOB_BY_ID)
        .bind(&id)
        .fetch_optional(&state.db)
        .await?;
    let original = original.ok_or_else(|| AppError::not_found("Tin tuyển dụng không tồnại"))?;

    let new_id = uuid::Uuid::new_v4().to_string();
    let now = Utc::now().naive_utc();
    let row: JobRow = sqlx::query_as(
        "INSERT INTO job_postings \
         (id, title, description, salary_min, salary_max, department, headcount, status, \
          created_by_id, created_at, updated_at) \
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::text::\"JobStatus\",$9,$10,$10) \
         RETURNING id, title, description, salary_min::float8 AS salary_min, \
         salary_max::float8 AS salary_max, department, headcount, status::text AS status, \
         is_featured, public_link, deadline, created_by_id, deleted_at, created_at, updated_at",
    )
    .bind(&new_id)
    .bind(format!("[Bản sao] {}", original.title))
    .bind(&original.description)
    .bind(original.salary_min)
    .bind(original.salary_max)
    .bind(&original.department)
    .bind(original.headcount.max(1))
    .bind(JOB_STATUS_DRAFT)
    .bind(&user.id)
    .bind(now)
    .fetch_one(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), job_json(&row)))
}

async fn remove(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Path(id): Path<String>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let row: Option<JobRow> = sqlx::query_as(JOB_BY_ID)
        .bind(&id)
        .fetch_optional(&state.db)
        .await?;
    if row.is_none() {
        return Err(AppError::not_found("Tin tuyển dụng không tồnại"));
    }
    let deleted: JobRow = sqlx::query_as(
        "DELETE FROM job_postings WHERE id = $1 \
         RETURNING id, title, description, salary_min::float8 AS salary_min, \
         salary_max::float8 AS salary_max, department, headcount, status::text AS status, \
         is_featured, public_link, deadline, created_by_id, deleted_at, created_at, updated_at",
    )
    .bind(&id)
    .fetch_one(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), job_json(&deleted)))
}
