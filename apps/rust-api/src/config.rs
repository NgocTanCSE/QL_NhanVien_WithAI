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

use std::sync::Arc;

/// Cấu hình ứng dụng đọc từ env (dotenvy::dotenv() được gọi đầu main trước Config::from_env()).
///
/// Nguyên tắc (port từ apps/backend/src/config/index.ts):
///   - JWT_SECRET bắt buộc — thiếu → panic với message rõ.
///   - DATABASE_URL bắt buộc — thiếu → panic.
///   - JWT_EXPIRES_IN: mặc định "7d", parse số ngày, hỗ trợ "7d" hoặc "7".
///   - CORS_ORIGINS: CSV; mặc định = FRONTEND_URL + http://localhost:8090.
#[derive(Debug, Clone)]
pub struct Config {
    pub database_url: String,
    pub jwt_secret: String,
    pub jwt_expires_in: usize, // days
    pub port: u16,
    pub frontend_url: String,
    pub cors_origins: Vec<String>,
    pub static_dir: String,
    pub node_env: String,
    pub is_prod: bool,
    pub app_version: String,
    /// Hosts của BFF proxy (chỉ host:port) — allowlist origin cho CSRF.
    pub bff_hosts: Vec<String>,
    // Google OAuth
    pub google_client_id: Option<String>,
    pub google_client_secret: Option<String>,
    pub backend_url: String,
    pub google_callback_url: String,
}

fn env_or_panic(key: &str) -> String {
    std::env::var(key).unwrap_or_else(|_| {
        panic!("{key} environment variable is required");
    })
}

impl Config {
    pub fn from_env() -> Self {
        let database_url = env_or_panic("DATABASE_URL");
        let jwt_secret = env_or_panic("JWT_SECRET");

        // JWT_EXPIRES_IN: "7d" | "7" → số ngày (usize).
        let jwt_expires_in = match std::env::var("JWT_EXPIRES_IN") {
            Ok(v) => {
                let trimmed = v.trim();
                let numeric = trimmed
                    .strip_suffix('d')
                    .or_else(|| trimmed.strip_suffix('D'))
                    .unwrap_or(trimmed);
                match numeric.parse::<usize>() {
                    Ok(days) if days > 0 => days,
                    _ => {
                        eprintln!("WARN: JWT_EXPIRES_IN '{v}' khong hop le, dung mac dinh 7 ngay");
                        7
                    }
                }
            }
            Err(_) => 7,
        };

        let port = std::env::var("PORT")
            .ok()
            .and_then(|v| v.parse::<u16>().ok())
            .unwrap_or(8080);
        let frontend_url = std::env::var("FRONTEND_URL")
            .ok()
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| "http://localhost:8080".to_string());

        // CORS_ORIGINS: CSV; mặc định = FRONTEND_URL + http://localhost:8090.
        let cors_origins = match std::env::var("CORS_ORIGINS").ok().filter(|v| !v.is_empty()) {
            Some(csv) => csv
                .split(',')
                .map(|o| o.trim().to_string())
                .filter(|o| !o.is_empty())
                .collect(),
            None => vec![frontend_url.clone(), "http://localhost:8090".to_string()],
        };

        let static_dir = std::env::var("STATIC_DIR")
            .ok()
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| "../rust-web/dist".to_string());

        let node_env = std::env::var("NODE_ENV").unwrap_or_else(|_| "development".to_string());
        let is_prod = node_env == "production";
        let app_version =
            std::env::var("APP_VERSION").unwrap_or_else(|_| env!("CARGO_PKG_VERSION").to_string());

        // BFF_HOSTS (port từ csrf.middleware.ts): chỉ host:port, phát sinh http/https khi dùng.
        let bff_hosts = std::env::var("BFF_HOSTS")
            .ok()
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| "localhost:3001,127.0.0.1:3001".to_string());
        let bff_hosts = bff_hosts
            .split(',')
            .map(|h| h.trim().to_string())
            .filter(|h| !h.is_empty())
            .collect();

        let google_client_id = std::env::var("GOOGLE_CLIENT_ID")
            .ok()
            .filter(|v| !v.is_empty());
        let google_client_secret = std::env::var("GOOGLE_CLIENT_SECRET")
            .ok()
            .filter(|v| !v.is_empty());
        let backend_url = std::env::var("BACKEND_URL")
            .ok()
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| "http://localhost:4000".to_string());
        let google_callback_url = std::env::var("GOOGLE_CALLBACK_URL")
            .ok()
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| format!("{backend_url}/auth/google/callback"));

        Self {
            database_url,
            jwt_secret,
            jwt_expires_in,
            port,
            frontend_url,
            cors_origins,
            static_dir,
            node_env,
            is_prod,
            app_version,
            bff_hosts,
            google_client_id,
            google_client_secret,
            backend_url,
            google_callback_url,
        }
    }

    /// All origins được phép (đã normalize, bỏ slash cuối) cho CSRF allowlist:
    /// FRONTEND_URL + CORS_ORIGINS + BFF_HOSTS (http/https).
    pub fn csrf_allowed_origins(&self) -> Vec<String> {
        let mut list: Vec<String> = Vec::new();
        list.push(self.frontend_url.clone());
        list.extend(self.cors_origins.clone());
        for host in &self.bff_hosts {
            list.push(format!("http://{host}"));
            list.push(format!("https://{host}"));
        }
        list.into_iter()
            .map(|o| normalize_origin(&o))
            .filter(|o| !o.is_empty())
            .collect()
    }

    /// Origins cho CORS layer (explicit list, vì allow_credentials(true) không được dùng wildcard).
    pub fn cors_allowlist(&self) -> Vec<String> {
        let mut list = self.cors_origins.clone();
        if !list.iter().any(|o| o == &self.frontend_url) {
            list.push(self.frontend_url.clone());
        }
        list
    }
}

/// Normalize origin: trim + bỏ slash cuối (port y hệt normalizeOrigin trong csrf.middleware.ts).
pub fn normalize_origin(origin: &str) -> String {
    origin.trim().trim_end_matches('/').to_string()
}

/// Convenience cho các nơi cần Arc<Config>.
pub fn arc_config() -> Arc<Config> {
    Arc::new(Config::from_env())
}
