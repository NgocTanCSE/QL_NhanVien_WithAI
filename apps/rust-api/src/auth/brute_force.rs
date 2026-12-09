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

//! Brute-force guard — port từ `apps/backend/src/modules/auth/brute-force.service.ts`.
//! In-memory (nhánh fallback của bản cũ): 5 lần sai → khoá 15 phút theo email.

use crate::error::AppError;
use axum::http::StatusCode;
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};

const MAX_ATTEMPTS: u32 = 5;
const LOCKOUT_MS: u128 = 15 * 60 * 1000;

#[derive(Clone, Copy, Default)]
struct Attempt {
    count: u32,
    locked_until_ms: u128,
}

#[derive(Clone, Default)]
pub struct BruteForce {
    inner: Arc<Mutex<HashMap<String, Attempt>>>,
}

fn now_ms() -> u128 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0)
}

impl BruteForce {
    pub fn new() -> Self {
        Self::default()
    }

    /// Trả 429 nếu email đang bị khoá tạm thời.
    pub fn check(&self, email: &str) -> Result<(), AppError> {
        let map = self.inner.lock().unwrap();
        if let Some(a) = map.get(email) {
            let now = now_ms();
            if a.locked_until_ms > now {
                let mins = ((a.locked_until_ms - now) / 60_000).max(1);
                return Err(AppError {
                    status: StatusCode::TOO_MANY_REQUESTS,
                    message: format!(
                        "Tai khoan bi khoa tam thoi. Vui long thu lai sau {mins} phut."
                    ),
                });
            }
        }
        Ok(())
    }

    pub fn record_failure(&self, email: &str) {
        let mut map = self.inner.lock().unwrap();
        let entry = map.entry(email.to_string()).or_default();
        entry.count += 1;
        if entry.count >= MAX_ATTEMPTS {
            entry.count = 0;
            entry.locked_until_ms = now_ms() + LOCKOUT_MS;
        }
    }

    pub fn reset(&self, email: &str) {
        let mut map = self.inner.lock().unwrap();
        map.remove(email);
    }
}
