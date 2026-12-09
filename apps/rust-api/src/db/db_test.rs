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

//! Test DB layer — chạy trên Postgres thật.
//! Connection: env `TEST_DATABASE_URL` (ưu tiên) → `DATABASE_URL` → bỏ qua test
//! (không fail) nếu cả hai đều không có.
//!
//! Mỗi test tự migrate và tự seed nếu DB còn trống → `cargo test db_` chạy
//! được trên DB mới tạo.

use crate::db::{self, models};

fn test_url() -> Option<String> {
    dotenvy::dotenv().ok();
    std::env::var("TEST_DATABASE_URL")
        .ok()
        .or_else(|| std::env::var("DATABASE_URL").ok())
}

async fn pool() -> Option<sqlx::PgPool> {
    let url = test_url()?;
    Some(db::connect(&url).await)
}

/// Migrate + seed nếu chưa có dữ liệu, trả về pool đã sẵn sàng.
async fn ready_pool() -> Option<sqlx::PgPool> {
    let pool = pool().await?;
    db::run_migrations(&pool)
        .await
        .expect("run migrations failed");
    let users: (i64,) = sqlx::query_as("SELECT count(*) FROM users")
        .fetch_one(&pool)
        .await
        .expect("count users");
    if users.0 == 0 {
        db::seed::seed_all(&pool).await.expect("seed failed");
    }
    Some(pool)
}

#[tokio::test]
async fn db_seed_counts() {
    let Some(pool) = ready_pool().await else {
        eprintln!("SKIP db_seed_counts: TEST_DATABASE_URL / DATABASE_URL not set");
        return;
    };

    let users: (i64,) = sqlx::query_as("SELECT count(*) FROM users")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(users.0, 4, "users phải = 4 persona");

    let quiz: (i64,) = sqlx::query_as("SELECT count(*) FROM quiz_questions")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(quiz.0, 15, "quiz_questions phải = 15");

    let emp: Option<(String,)> = sqlx::query_as(
        "SELECT employee_code FROM employee_profiles WHERE employee_code = 'EMP-0001'",
    )
    .fetch_optional(&pool)
    .await
    .unwrap();
    assert_eq!(emp.map(|(c,)| c), Some("EMP-0001".to_string()));

    let with_score: (i64,) =
        sqlx::query_as("SELECT count(*) FROM applications WHERE ai_matching_score IS NOT NULL")
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(with_score.0, 0, "ai_matching_score phải NULL sau seed");
}

#[tokio::test]
async fn db_model_roundtrip() {
    let Some(pool) = ready_pool().await else {
        eprintln!("SKIP db_model_roundtrip: TEST_DATABASE_URL / DATABASE_URL not set");
        return;
    };

    // FromRow struct + enum string + khoá chính UUID
    let user: models::User = sqlx::query_as("SELECT * FROM users WHERE email = 'admin@ats.com'")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(user.email, "admin@ats.com");
    assert_eq!(user.role, models::enums::USER_ROLE_ADMIN);
    assert!(user.password_hash.as_ref().unwrap().starts_with("$2"));

    // JSONB decode qua Json<Value> + bytea Vec<u8>
    let candidate: models::Candidate =
        sqlx::query_as("SELECT * FROM candidates WHERE email = 'alice@example.com'")
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(candidate.full_name, "Alice");
    assert_eq!(candidate.source, models::enums::CANDIDATE_SOURCE_DIRECT);
    let skills = candidate.skills.0.as_array().unwrap();
    assert_eq!(skills.len(), 3);

    // DECIMAL → f64 (text format parse của sqlx) + enum bind text → PG enum
    let base: (f64,) = sqlx::query_as(
        "SELECT base_salary FROM employee_profiles WHERE employee_code = 'EMP-0001'",
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    assert!(
        (base.0 - 15_000_000.0).abs() < 0.01,
        "base_salary EMP-0001 = 15.000.000"
    );

    let hired: (i64,) = sqlx::query_as("SELECT count(*) FROM applications WHERE status = $1")
        .bind(models::enums::APPLICATION_STATUS_HIRED)
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(hired.0, 1, "có đúng 1 application HIRED");
}
