#!/usr/bin/env bash
# Copyright 2026 NgocTanCSE (Lê Ngọc Tân)
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

# run-rust-dev.sh — dev stack Rust: BE (axum, cargo run --bin ats-api) +
# FE (Dioxus trunk serve) chạy song song trên host, dùng PG dev bên ngoài
# (sentinel-test-pg @ 127.0.0.1:55434). Không cần Docker cho dev.
#
# Usage: bash scripts/run-rust-dev.sh
#   DATABASE_URL=... JWT_SECRET=... bash scripts/run-rust-dev.sh   # override env

set -euo pipefail
cd "$(dirname "$0")/../apps/rust-api"

export DATABASE_URL="${DATABASE_URL:-postgresql://blockchain:blockchain_main@127.0.0.1:55434/ats_rust}"
export JWT_SECRET="${JWT_SECRET:-dev-only-jwt-secret-change-me}"
export FRONTEND_URL="${FRONTEND_URL:-http://localhost:8090}"
export PORT="${PORT:-8080}"
# Dev: FE chạy trunk :8090 gọi API root; không serve static trong BE.
export SERVE_STATIC="${SERVE_STATIC:-false}"

BE_PID=""
FE_PID=""

cleanup() {
  # Tử BE trước, FE sau; 2>/dev/null vì trap cũng chạy khi đã kill rồi.
  [ -n "$BE_PID" ] && kill "$BE_PID" 2>/dev/null || true
  [ -n "$FE_PID" ] && kill "$FE_PID" 2>/dev/null || true
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "==> BE: ats-api sẵn sàng khi thấy 'listening on' (http://localhost:${PORT})"
cargo run --bin ats-api &
BE_PID=$!

cd ../rust-web
echo "==> FE: trunk serve tại http://localhost:8090 (dev), gọi API http://localhost:${PORT}"
trunk serve --port 8090 &
FE_PID=$!

echo "==> URLs: API=http://localhost:${PORT} | FE=http://localhost:8090"
wait
