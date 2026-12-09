# syntax=docker/dockerfile:1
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

# ATS Rust — multi-stage build (BE axum + FE Dioxus).
# Stage web: trunk build --release → dist/; stage runtime: binary + FE static.
# API tự migrate qua sqlx::migrate!("./migrations") khi khởi động và serve FE tại
# STATIC_DIR=/app/web (SPA fallback → index.html). Image self-contained, không cần mount dist.

##########
# Builder
##########
FROM rust:1-slim-bookworm AS builder
WORKDIR /app

# gcc (có sẵn trong rust:slim) + pkg-config/openssl (native deps) + cmake (aws-lc-rs)
# + ca-certificates (fetch crates qua TLS).
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        build-essential \
        pkg-config \
        libssl-dev \
        ca-certificates \
        cmake \
    && rm -rf /var/lib/apt/lists/*

# 1) Layer cache dependencies: copy manifests + dummy src trước.
#    Dummy main gọi hàm trong dummy lib → toàn bộ dependency graph được compile.
COPY apps/rust-api/Cargo.toml apps/rust-api/Cargo.lock ./
RUN mkdir -p src \
    && echo 'pub fn _warm() {}' > src/lib.rs \
    && echo 'fn main() { ats_api::_warm(); }' > src/main.rs
RUN cargo build --release --bin ats-api

# 2) Copy source thật + migrations. sqlx::migrate!("./migrations") nhúng file .sql
#    vào binary lúc compile → runtime không cần có migrations.
COPY apps/rust-api/src ./src
COPY apps/rust-api/migrations ./migrations
# touch để cargo nhìn thấy file mới hơn artifacts cache layer trên.
RUN touch src/main.rs src/lib.rs \
    && cargo build --release --bin ats-api --bin seed

##########
# FE builder (Dioxus + trunk)
##########
FROM rust:1-slim-bookworm AS web-builder

# Trunk prebuilt (nhanh hơn cargo install); wasm-bindgen-cli do trunk tự tải.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*
RUN curl -sSfL https://github.com/trunk-rs/trunk/releases/download/v0.22.2/trunk-x86_64-unknown-linux-gnu.tar.gz \
    | tar -xz -C /usr/local/bin \
    && trunk --version
RUN rustup target add wasm32-unknown-unknown

WORKDIR /web
COPY apps/rust-web ./apps/rust-web
WORKDIR /web/apps/rust-web
RUN trunk build --release

##########
# Runtime
##########
FROM debian:bookworm-slim AS runtime
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Non-root user, UID/GID cố định (idempotent qua rebuild).
RUN groupadd --gid 10001 ats \
    && useradd --uid 10001 --gid ats --shell /usr/sbin/nologin ats

COPY --from=builder --chown=ats:ats /app/target/release/ats-api /usr/local/bin/ats-api
COPY --from=builder --chown=ats:ats /app/target/release/seed /usr/local/bin/seed
COPY --from=web-builder --chown=ats:ats /web/apps/rust-web/dist /app/web

ENV PORT=8080 \
    STATIC_DIR=/app/web

USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/ats-api"]
