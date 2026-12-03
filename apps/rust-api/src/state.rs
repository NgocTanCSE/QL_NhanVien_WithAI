use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::time::Instant;

use sqlx::PgPool;

use crate::auth::brute_force::BruteForce;
use crate::config::Config;

/// State chia sẻ cho mọi handler/middleware.
#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub config: Arc<Config>,
    pub brute: BruteForce,
    pub rate: Arc<Mutex<HashMap<String, RateRecord>>>,
    pub started: Instant,
}

#[derive(Clone, Copy)]
pub struct RateRecord {
    pub count: u32,
    pub start: Instant,
}

impl AppState {
    pub fn new(db: PgPool, config: Arc<Config>) -> Self {
        Self {
            db,
            config,
            brute: BruteForce::new(),
            rate: Arc::new(Mutex::new(HashMap::new())),
            started: Instant::now(),
        }
    }
}
