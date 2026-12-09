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

//! Payslips module — 6 endpoint (port payslips.controller.ts + service).
//! Payroll VN: ngày thực của tháng, BHXH 8% + BHYT 1.5% + BHTN 1%,
//! PIT lũy tiến 5 bậc (11/18/32/54tr), giảm trừ 11tr; bỏ qua NV chưa có lương.
use axum::extract::{OriginalUri, Path, Query, State};
use axum::http::header;
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::{NaiveDate, NaiveDateTime, Utc};
use serde::Deserialize;
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::db::models::Payslip;
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/payslips/my-payslips", get(my_payslips))
        .route("/payslips/all", get(all))
        .route("/payslips/{id}/view", post(view))
        .route("/payslips/{id}/export", get(export))
        .route("/payslips", post(create))
        .route("/payslips/generate-monthly", post(generate_monthly))
}

async fn my_payslips(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let rows: Vec<Payslip> = sqlx::query_as(
        "SELECT id, user_id, month, year, base_salary::float8 AS base_salary, \
         bonus::float8 AS bonus, deductions::float8 AS deductions, \
         net_salary::float8 AS net_salary, file_url, is_viewed, status, processed_by, \
         created_at, updated_at FROM payslips WHERE user_id = $1 \
         ORDER BY year DESC, month DESC",
    )
    .bind(&user.id)
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}

async fn all(
    State(state): State<AppState>,
    user: AuthUser,
    Query(q): Query<std::collections::HashMap<String, String>>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let month: Option<i32> = q.get("month").and_then(|v| v.parse().ok());
    let year: Option<i32> = q.get("year").and_then(|v| v.parse().ok());
    let rows: Vec<Payslip> = sqlx::query_as(
        "SELECT id, user_id, month, year, base_salary::float8 AS base_salary, \
         bonus::float8 AS bonus, deductions::float8 AS deductions, \
         net_salary::float8 AS net_salary, file_url, is_viewed, status, processed_by, \
         created_at, updated_at FROM payslips \
         WHERE ($1::int IS NULL OR month = $1) AND ($2::int IS NULL OR year = $2) \
         ORDER BY year DESC, month DESC LIMIT 500",
    )
    .bind(month)
    .bind(year)
    .fetch_all(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), rows))
}

async fn view(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    let row: Option<Payslip> = sqlx::query_as(
        "UPDATE payslips SET is_viewed = true WHERE id = $1 AND user_id = $2 \
         RETURNING id, user_id, month, year, base_salary::float8 AS base_salary, \
         bonus::float8 AS bonus, deductions::float8 AS deductions, \
         net_salary::float8 AS net_salary, file_url, is_viewed, status, processed_by, \
         created_at, updated_at",
    )
    .bind(&id)
    .bind(&user.id)
    .fetch_optional(&state.db)
    .await?;
    row.map(|p| ok(&uri.to_string(), p))
        .ok_or_else(|| AppError::not_found("Phieu luong khong ton tai"))
}

fn escape_pdf(s: &str) -> String {
    s.replace('\\', "\\\\")
        .replace('(', "\\(")
        .replace(')', "\\)")
}

/// Sinh PDF tối giản hợp lệ (1 trang, text Helvetica) — thay pdfkit của TS.
fn simple_pdf(title: &str, lines: &[String]) -> Vec<u8> {
    let mut content = String::new();
    content.push_str("BT\n/F1 16 Tf\n50 800 Td\n");
    content.push_str(&format!(
        "({}) Tj\nET\nBT\n/F1 11 Tf\n50 770 Td\n14 TL\n",
        escape_pdf(title)
    ));
    for line in lines {
        content.push_str(&format!("({}) Tj\nT*\n", escape_pdf(line)));
    }
    content.push_str("ET\n");
    let objs = [
        "<</Type/Catalog/Pages 2 0 R>>".to_string(),
        "<</Type/Pages/Kids[3 0 R]/Count 1>>".to_string(),
        "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>".to_string(),
        format!("<</Length {}>>\nstream\n{}\nendstream", content.len(), content),
        "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>".to_string(),
    ];
    let mut out = String::from("%PDF-1.4\n");
    let mut offsets: Vec<usize> = Vec::new();
    for (i, obj) in objs.iter().enumerate() {
        offsets.push(out.len());
        out.push_str(&format!("{} 0 obj\n{}\nendobj\n", i + 1, obj));
    }
    let xref = out.len();
    out.push_str(&format!(
        "xref\n0 {}\n0000000000 65535 f \n",
        objs.len() + 1
    ));
    for off in offsets {
        out.push_str(&format!("{:010} 00000 n \n", off));
    }
    out.push_str(&format!(
        "trailer\n<</Size {}/Root 1 0 R>>\nstartxref\n{}\n%%EOF",
        objs.len() + 1,
        xref
    ));
    out.into_bytes()
}

async fn export(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<String>,
) -> Result<Response, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    let row: Option<Payslip> = sqlx::query_as(
        "SELECT id, user_id, month, year, base_salary::float8 AS base_salary, \
         bonus::float8 AS bonus, deductions::float8 AS deductions, \
         net_salary::float8 AS net_salary, file_url, is_viewed, status, processed_by, \
         created_at, updated_at FROM payslips WHERE id = $1",
    )
    .bind(&id)
    .fetch_optional(&state.db)
    .await?;
    let p = row.ok_or_else(|| AppError::not_found("Phieu luong khong ton tai"))?;
    let lines = vec![
        format!("Nhan vien (user_id): {}", p.user_id),
        format!("Ky luong: {}/{}", p.month, p.year),
        format!("Luong co ban: {:.0} VND", p.base_salary),
        format!("Thuong: {:.0} VND", p.bonus),
        format!("Khau tru: {:.0} VND", p.deductions),
        format!("Thuc nhan: {:.0} VND", p.net_salary),
        format!("Trang thai: {}", p.status),
    ];
    let bytes = simple_pdf(&format!("PHIEU LUONG THANG {}/{}", p.month, p.year), &lines);
    Ok((
        [
            (header::CONTENT_TYPE, "application/pdf".to_string()),
            (
                header::CONTENT_DISPOSITION,
                format!("inline; filename=\"payslip-{id}.pdf\""),
            ),
        ],
        bytes,
    )
        .into_response())
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct CreatePayslipDto {
    user_id: String,
    month: i32,
    year: i32,
    base_salary: f64,
    #[serde(default)]
    bonus: Option<f64>,
    #[serde(default)]
    deductions: Option<f64>,
    #[serde(default)]
    status: Option<String>,
}

async fn create(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<CreatePayslipDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    if !(1..=12).contains(&dto.month) {
        return Err(AppError::bad_request("Thang phai tu 1 den 12"));
    }
    let bonus = dto.bonus.unwrap_or(0.0);
    let deductions = dto.deductions.unwrap_or(0.0);
    let net = dto.base_salary + bonus - deductions;
    let status = dto.status.unwrap_or_else(|| "DRAFT".to_string());
    let now = Utc::now().naive_utc();
    let row: Payslip = sqlx::query_as(
        "INSERT INTO payslips (id, user_id, month, year, base_salary, bonus, deductions, net_salary, status, processed_by, created_at, updated_at) \
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11) \
         RETURNING id, user_id, month, year, base_salary::float8 AS base_salary, \
         bonus::float8 AS bonus, deductions::float8 AS deductions, \
         net_salary::float8 AS net_salary, file_url, is_viewed, status, processed_by, \
         created_at, updated_at",
    )
    .bind(uuid::Uuid::new_v4().to_string())
    .bind(&dto.user_id)
    .bind(dto.month)
    .bind(dto.year)
    .bind(dto.base_salary)
    .bind(bonus)
    .bind(deductions)
    .bind(net)
    .bind(&status)
    .bind(&user.id)
    .bind(now)
    .fetch_one(&state.db)
    .await?;
    Ok(ok(&uri.to_string(), row))
}

fn progressive_tax(taxable: f64) -> f64 {
    if taxable <= 0.0 {
        return 0.0;
    }
    let brackets = [
        (11_000_000.0, 0.05),
        (18_000_000.0, 0.10),
        (32_000_000.0, 0.15),
        (54_000_000.0, 0.20),
    ];
    let mut tax = 0.0;
    let mut lower = 0.0;
    for (limit, rate) in brackets {
        if taxable <= lower {
            break;
        }
        let upper = taxable.min(limit);
        tax += (upper - lower) * rate;
        lower = limit;
    }
    if taxable > 54_000_000.0 {
        tax += (taxable - 54_000_000.0) * 0.25;
    }
    tax
}

#[derive(Deserialize)]
struct GenerateMonthlyDto {
    month: i32,
    year: i32,
}

async fn generate_monthly(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
    Json(dto): Json<GenerateMonthlyDto>,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;
    if !(1..=12).contains(&dto.month) {
        return Err(AppError::bad_request("Thang phai tu 1 den 12"));
    }
    let first = NaiveDate::from_ymd_opt(dto.year, dto.month as u32, 1)
        .ok_or_else(|| AppError::bad_request("Thang/nam khong hop le"))?;
    let next = if dto.month == 12 {
        NaiveDate::from_ymd_opt(dto.year + 1, 1, 1)
    } else {
        NaiveDate::from_ymd_opt(dto.year, dto.month as u32 + 1, 1)
    }
    .ok_or_else(|| AppError::bad_request("Thang/nam khong hop le"))?;
    let days_in_month = (next - first).num_days() as f64;
    let first_dt = first.and_hms_opt(0, 0, 0).unwrap();
    let next_dt = next.and_hms_opt(0, 0, 0).unwrap();

    let employees: Vec<(String, String, Option<f64>)> =
        sqlx::query_as("SELECT user_id, employee_code, base_salary::float8 FROM employee_profiles")
            .fetch_all(&state.db)
            .await?;

    let mut count = 0;
    let mut skipped: Vec<String> = Vec::new();
    let now = Utc::now().naive_utc();

    for (user_id, code, base) in employees {
        let gross = base.unwrap_or(0.0);
        if gross <= 0.0 {
            skipped.push(code);
            continue;
        }
        let leaves: Vec<(NaiveDateTime, NaiveDateTime)> = sqlx::query_as(
            "SELECT start_date, end_date FROM leave_requests \
             WHERE user_id = $1 AND status::text = 'APPROVED' AND type::text = 'UNPAID' \
             AND end_date >= $2 AND start_date < $3",
        )
        .bind(&user_id)
        .bind(first_dt)
        .bind(next_dt)
        .fetch_all(&state.db)
        .await?;
        let mut unpaid_days = 0i64;
        for (s, e) in leaves {
            let start = s.max(first_dt);
            let end = e.min(next_dt - chrono::TimeDelta::seconds(1));
            if end >= start {
                unpaid_days += (end.date() - start.date()).num_days() + 1;
            }
        }
        unpaid_days = unpaid_days.min(days_in_month as i64);

        let day_rate = gross / days_in_month;
        let unpaid_deduction = unpaid_days as f64 * day_rate;
        let bhxh = gross * 0.08;
        let bhyt = gross * 0.015;
        let bhtn = gross * 0.01;
        let insurance = bhxh + bhyt + bhtn;
        let taxable = (gross - insurance - 11_000_000.0).max(0.0);
        let pit = progressive_tax(taxable);
        let total_deductions = insurance + pit + unpaid_deduction;
        let net = gross - total_deductions;

        let existing: (i64,) = sqlx::query_as(
            "SELECT count(*) FROM payslips WHERE user_id = $1 AND month = $2 AND year = $3",
        )
        .bind(&user_id)
        .bind(dto.month)
        .bind(dto.year)
        .fetch_one(&state.db)
        .await?;
        if existing.0 > 0 {
            continue;
        }
        sqlx::query(
            "INSERT INTO payslips (id, user_id, month, year, base_salary, bonus, deductions, net_salary, status, processed_by, created_at, updated_at) \
             VALUES ($1,$2,$3,$4,$5,0,$6,$7,'DRAFT',$8,$9,$9)",
        )
        .bind(uuid::Uuid::new_v4().to_string())
        .bind(&user_id)
        .bind(dto.month)
        .bind(dto.year)
        .bind(gross)
        .bind(total_deductions)
        .bind(net)
        .bind(&user.id)
        .bind(now)
        .execute(&state.db)
        .await?;
        count += 1;
    }

    Ok(ok(
        &uri.to_string(),
        json!({
            "message": format!("Da khoi tao {count} phieu luong cho thang {}/{}", dto.month, dto.year),
            "count": count,
            "skipped": skipped,
        }),
    ))
}
