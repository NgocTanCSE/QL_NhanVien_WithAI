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
