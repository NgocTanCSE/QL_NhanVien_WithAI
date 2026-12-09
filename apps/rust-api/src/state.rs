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
    /// True khi axum serve FE static: API nằm dưới `/api`, static không bị rate-limit.
    pub static_mode: bool,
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
            static_mode: false,
        }
    }
}
