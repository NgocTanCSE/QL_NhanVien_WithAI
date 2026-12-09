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

//! DB layer — R1-A2.
//! - `connect`: khởi tạo PgPool từ connection string.
//! - `run_migrations`: chạy các file trong `migrations/` qua `sqlx::migrate!`.
//! - `models`: 20 struct `FromRow` (1 file mỗi domain, re-export ở `models/mod.rs`).
//! - `seed`: port 1:1 `packages/db/prisma/seed.ts`.

pub mod models;
pub mod seed;

/// Kết nối PostgreSQL — PgPoolOptions, max 10 connections.
/// `expect` vì nếu không connect được thì server không chạy được gì cả.
pub async fn connect(url: &str) -> sqlx::PgPool {
    sqlx::postgres::PgPoolOptions::new()
        .max_connections(10)
        .acquire_timeout(std::time::Duration::from_secs(10))
        .connect(url)
        .await
        .expect("Khong ket noi duoc PostgreSQL — kiem tra DATABASE_URL (host, port, user, password, database)")
}

/// Chạy migrations từ thư mục `./migrations` (relative CARGO_MANIFEST_DIR).
pub async fn run_migrations(pool: &sqlx::PgPool) -> Result<(), sqlx::migrate::MigrateError> {
    sqlx::migrate!("./migrations").run(pool).await
}

#[cfg(test)]
mod db_test;
