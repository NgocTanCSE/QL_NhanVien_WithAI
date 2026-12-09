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

//! Employees module — 8 endpoint (port employees.controller.ts + service).
use axum::extract::{OriginalUri, Path, State};
use axum::routing::get;
use axum::{Json, Router};
use chrono::{NaiveDate, NaiveDateTime, Utc};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::db::models::{EmployeeProfile, OnboardingTask};
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/employees/profile", get(profile).put(update_profile))
        .route("/employees/onboarding", get(onboarding))
        .route(
            "/employees/onboarding/{id}",
            axum::routing::put(update_onboarding),
        )
        .route("/employees/all-onboarding", get(all_onboarding))
        .route(
            "/employees/{id}/setup-onboarding",
            axum::routing::post(setup_onboarding),
        )
        .route("/employees/admin/all", get(admin_all))
        .route("/employees/admin/{id}", axum::routing::put(admin_update))
}

const DEFAULT_TASKS: [(&str, &str); 4] = [
    (
        "Hoàn thiện hồ sơ",
        "Bổ sung thông tin cá nhân và giấy tờ cần thiết.",
    ),
    ("Ký hợp đồng", "Ký hợp đồng lao động với phòng HR."),
    ("Nhận thiết bị", "Nhận laptop và tài khoản làm việc."),
    ("Định hướng", "Tham gia buổi định hướng văn hoá công ty."),
];

async fn profile(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let row: Option<EmployeeProfile> = sqlx::query_as(
        "SELECT id, user_id, employee_code, department, position, base_salary::float8 AS base_salary, \
         join_date, bank_account, tax_code, address, notes, created_at, updated_at \
         FROM employee_profiles WHERE user_id = $1",
    )
    .bind(&user.id)
    .fetch_optional(&state.db)
    .await?;
    row.map(|p| ok(&uri.to_string(), p))
        .ok_or_else(|| AppError::not_found("Ho so nhan vien khong ton tai"))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct UpdateProfileDto {
    #[serde(default)]
    full_name: Option<String>,
    #[serde(default)]
    department: Option<String>,
    #[serde(default)]
    position: Option<String>,
    #[serde(default)]
    base_salary: Option<f64>,
    #[serde(default)]
    bank_account: Option<String>,
    #[serde(default)]
    tax_code: Option<String>,
    #[serde(default)]
    address: Option<String>,
    #[serde(default)]
    employee_code: Option<String>,
    #[serde(default)]
    join_date: Option<String>,
    #[serde(default)]
    notes: Option<String>,
}

fn parse_date(s: &Option<String>) -> Option<NaiveDateTime> {
    s.as_deref()
        .and_then(|v| NaiveDate::parse_from_str(v, "%Y-%m-%d").ok())
        .and_then(|d| d.and_hms_opt(0, 0, 0))
}

async fn update_profile(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<UpdateProfileDto>,
) -> Result<Json<Value>, AppError> {
    if let Some(name) = &dto.full_name {
        let _ = sqlx::query("UPDATE users SET full_name = $1, updated_at = $2 WHERE id = $3")
            .bind(name)
            .bind(Utc::now().naive_utc())
            .bind(&user.id)
            .execute(&state.db)
            .await;
    }
    let join_date = parse_date(&dto.join_date);
    let row: Option<EmployeeProfile> = sqlx::query_as(
        "UPDATE employee_profiles SET department = COALESCE($1, department), \
         position = COALESCE($2, position), base_salary = COALESCE($3, base_salary), \
         bank_account = COALESCE($4, bank_account), tax_code = COALESCE($5, tax_code), \
         address = COALESCE($6, address), employee_code = COALESCE($7, employee_code), \
         join_date = COALESCE($8, join_date), notes = COALESCE($9, notes), updated_at = $10 \
         WHERE user_id = $11 \
         RETURNING id, user_id, employee_code, department, position, base_salary::float8 AS base_salary, \
         join_date, bank_account, tax_code, address, notes, created_at, updated_at",
    )
    .bind(&dto.department)
    .bind(&dto.position)
    .bind(dto.base_salary)
    .bind(&dto.bank_account)
    .bind(&dto.tax_code)
    .bind(&dto.address)
    .bind(&dto.employee_code)
    .bind(join_date)
    .bind(&dto.notes)
    .bind(Utc::now().naive_utc())
    .bind(&user.id)
    .fetch_optional(&state.db)
    .await?;
    row.map(|p| ok(&uri.to_string(), p))
        .ok_or_else(|| AppError::not_found("Ho so nhan vien khong ton tai"))
}

async fn onboarding(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let rows: Vec<OnboardingTask> = sqlx::query_as(
        "SELECT id, user_id, title, description, is_completed, created_at \
         FROM onboarding_tasks WHERE user_id = $1 ORDER BY created_at",
    )
    .bind(&user.id)
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct UpdateOnboardingDto {
    is_completed: bool,
}

async fn update_onboarding(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<UpdateOnboardingDto>,
) -> Result<Json<Value>, AppError> {
    let row: Option<OnboardingTask> = sqlx::query_as(
        "UPDATE onboarding_tasks SET is_completed = $1 WHERE id = $2 AND user_id = $3 \
         RETURNING id, user_id, title, description, is_completed, created_at",
    )
    .bind(dto.is_completed)
    .bind(&id)
    .bind(&user.id)
    .fetch_optional(&state.db)
    .await?;
    row.map(|t| ok(&uri.to_string(), t))
        .ok_or_else(|| AppError::not_found("Task khong ton tai"))
}

#[derive(sqlx::FromRow, serde::Serialize)]
struct AllOnboardingRow {
    id: String,
    user_id: String,
    title: String,
    description: Option<String>,
    is_completed: bool,
    created_at: NaiveDateTime,
    email: Option<String>,
    full_name: Option<String>,
}

async fn all_onboarding(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let rows: Vec<AllOnboardingRow> = sqlx::query_as(
        "SELECT t.id, t.user_id, t.title, t.description, t.is_completed, t.created_at, \
         u.email, u.full_name FROM onboarding_tasks t LEFT JOIN users u ON u.id = t.user_id \
         ORDER BY t.created_at DESC",
    )
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}

async fn setup_onboarding(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let exists: Option<(String,)> = sqlx::query_as("SELECT id FROM users WHERE id = $1")
        .bind(&id)
        .fetch_optional(&state.db)
        .await?;
    if exists.is_none() {
        return Err(AppError::not_found("Nguoi dung khong ton tai"));
    }
    let existing: (i64,) =
        sqlx::query_as("SELECT count(*) FROM onboarding_tasks WHERE user_id = $1")
            .bind(&id)
            .fetch_one(&state.db)
            .await?;
    let mut created = 0;
    if existing.0 == 0 {
        let now = Utc::now().naive_utc();
        for (title, description) in DEFAULT_TASKS {
            sqlx::query(
                "INSERT INTO onboarding_tasks (id, user_id, title, description, is_completed, created_at) \
                 VALUES ($1,$2,$3,$4,false,$5)",
            )
            .bind(uuid::Uuid::new_v4().to_string())
            .bind(&id)
            .bind(title)
            .bind(description)
            .bind(now)
            .execute(&state.db)
            .await?;
            created += 1;
        }
    }
    Ok(ok(
        &uri.to_string(),
        json!({ "message": format!("Da tao {created} task onboarding"), "created": created }),
    ))
}

#[derive(sqlx::FromRow, serde::Serialize)]
struct AdminEmployeeRow {
    id: String,
    user_id: String,
    employee_code: String,
    department: String,
    position: String,
    base_salary: Option<f64>,
    join_date: NaiveDateTime,
    email: Option<String>,
    full_name: Option<String>,
}

async fn admin_all(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let rows: Vec<AdminEmployeeRow> = sqlx::query_as(
        "SELECT e.id, e.user_id, e.employee_code, e.department, e.position, \
         e.base_salary::float8 AS base_salary, e.join_date, u.email, u.full_name \
         FROM employee_profiles e LEFT JOIN users u ON u.id = e.user_id \
         ORDER BY e.employee_code",
    )
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}

async fn admin_update(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<UpdateProfileDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let join_date = parse_date(&dto.join_date);
    let row: Option<AdminEmployeeRow> = sqlx::query_as(
        "UPDATE employee_profiles SET department = COALESCE($1, department), \
         position = COALESCE($2, position), base_salary = COALESCE($3, base_salary), \
         employee_code = COALESCE($4, employee_code), join_date = COALESCE($5, join_date), \
         notes = COALESCE($6, notes), updated_at = $7 \
         WHERE id = $8 \
         RETURNING id, user_id, employee_code, department, position, \
         base_salary::float8 AS base_salary, join_date, \
         (SELECT email FROM users WHERE id = user_id) AS email, \
         (SELECT full_name FROM users WHERE id = user_id) AS full_name",
    )
    .bind(&dto.department)
    .bind(&dto.position)
    .bind(dto.base_salary)
    .bind(&dto.employee_code)
    .bind(join_date)
    .bind(&dto.notes)
    .bind(Utc::now().naive_utc())
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    row.map(|e| ok(&uri.to_string(), e))
        .ok_or_else(|| AppError::not_found("Nhan vien khong ton tai"))
}
