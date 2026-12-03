//! DB layer — R1-A2.
//! - `connect`: khởi tạo PgPool từ connection string.
//! - `run_migrations`: chạy các file trong `migrations/` qua `sqlx::migrate!`.
//! - `models`: 20 struct `FromRow` (1 file mỗi domain, re-export ở `models/mod.rs`).
//! - `seed`: port 1:1 `packages/db/prisma/seed.ts`.

use sqlx::PgPool;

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
