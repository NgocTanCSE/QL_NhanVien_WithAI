# syntax=docker/dockerfile:1
# ats-api (apps/rust-api) — multi-stage build.
# LƯU Ý: FE (apps/rust-web, Dioxus+trunk) KHÔNG build trong image (trunk build nặng).
# Image chỉ chứa binary BE; FE dist được mount qua docker-compose.yml vào /app/web
# (STATIC_DIR=/app/web). API tự migrate qua sqlx::migrate!("./migrations") khi khởi động.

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

ENV PORT=8080 \
    STATIC_DIR=/app/web

USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/ats-api"]
