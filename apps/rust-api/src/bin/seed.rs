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

//! Seed binary — `cargo run --bin seed`.
//! connect → migrate → seed (cả migrate lẫn seed đều chạy trong bin này).

use ats_api::db;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    dotenvy::dotenv().ok();
    let url = std::env::var("DATABASE_URL").unwrap_or_else(|_| {
        "postgresql://blockchain:blockchain_main@127.0.0.1:55434/ats_rust".to_string()
    });
    println!("Connecting to {url} ...");

    let pool = db::connect(&url).await;
    db::run_migrations(&pool)
        .await
        .expect("run migrations failed");
    println!("Migrations OK");

    db::seed::seed_all(&pool).await?;
    Ok(())
}
