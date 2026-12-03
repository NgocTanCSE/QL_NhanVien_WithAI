#!/usr/bin/env bash
#
# rust-parity.sh — đối chiếu 118 route trong docs/rust/api-contract.md với
# Rust server (BASE_URL, mặc định http://localhost:8082).
#
# - Parse bảng markdown contract: Module | Method | Path | Guards | Roles |
#   Body | Param | Query | Note.
# - Gọi từng route bằng curl, KHÔNG token, không Origin/Referer (vượt CSRF
#   rule 4 — server-to-server).
# - Expected tối thiểu:
#     Guards chứa AuthGuard/RolesGuard (route cần auth)
#         → 401|403 = PASS (route tồn tại, auth đúng trả 401 khi không token)
#     Guards trống (public)
#         → 2xx|302|400 = PASS (RAW redirect → 302; body invalid → 400)
#     404 = STUB (route chưa port — module router trống)
#     429 = RATE (vượt rate limit 100/60s — không tính FAIL)
#     Còn lại = FAIL
#
# Ghi chú:
#   - Public chấp nhận thêm 422: axum 0.8 Json extractor → 422 cho body
#     thiếu field (tương đương 400 validation của NestJS).
#   - GET /auth/google + /auth/google/callback: OAuth redirect — KHÔNG có
#     JWT trước khi đăng nhập (contract ghi AuthGuard('jwt') là doc quirk).
#     Chấp nhận 302 (redirect) | 503 (Google chưa cấu hình).
#
# Usage:
#   ./scripts/rust-parity.sh             # test server đang chạy sẵn
#   ./scripts/rust-parity.sh --start     # tự start server (cargo) nếu chưa up
#
# Env: BASE_URL (default http://localhost:8082), DATABASE_URL, JWT_SECRET
#      (DATABASE_URL/JWT_SECRET chỉ cần khi dùng --start).

set -u

BASE_URL="${BASE_URL:-http://localhost:8082}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONTRACT="$SCRIPT_DIR/../docs/rust/api-contract.md"
AUTO_START=0
[[ "${1:-}" == "--start" ]] && AUTO_START=1

SERVER_PID=""

cleanup() {
    if [[ -n "$SERVER_PID" ]] && kill -0 "$SERVER_PID" 2>/dev/null; then
        kill "$SERVER_PID" 2>/dev/null
    fi
}
trap cleanup EXIT

trim() {
    local s="$1"
    s="${s#"${s%%[![:space:]]*}"}"
    s="${s%"${s##*[![:space:]]}"}"
    printf '%s' "$s"
}

server_up() {
    curl -s -o /dev/null --max-time 3 "$BASE_URL/health"
}

if ! server_up; then
    if [[ "$AUTO_START" != "1" ]]; then
        echo "ERROR: $BASE_URL không trả lời /health."
        echo "  - Start server: cd apps/rust-api && DATABASE_URL=... JWT_SECRET=... PORT=8082 cargo run --bin ats-api"
        echo "  - Hoặc chạy: $0 --start"
        exit 1
    fi
    echo "[parity] Server chưa up — tự start..."
    export DATABASE_URL="${DATABASE_URL:-postgresql://blockchain:blockchain_main@127.0.0.1:55434/ats_rust}"
    export JWT_SECRET="${JWT_SECRET:-rust-parity-dev-secret}"
    PORT="${BASE_URL##*:}"
    export PORT
    BIN="$SCRIPT_DIR/../apps/rust-api/target/debug/ats-api"
    if [[ ! -x "$BIN" ]]; then
        echo "[parity] Chưa build — chạy cargo build..."
        (cd "$SCRIPT_DIR/../apps/rust-api" && cargo build) || exit 1
    fi
    "$BIN" > /tmp/rust-parity-server.log 2>&1 &
    SERVER_PID=$!
    for i in $(seq 1 30); do
        server_up && break
        sleep 1
    done
    server_up || { echo "ERROR: server không start được — xem /tmp/rust-parity-server.log"; exit 1; }
    echo "[parity] Server up (pid $SERVER_PID, port $PORT)"
fi

UUID="00000000-0000-4000-8000-000000000000"
pass=0; stub=0; fail=0; rate=0
printf '%-7s %-46s %-6s  %s\n' "METHOD" "PATH" "->" "STATUS"
printf '%s\n' "------------------------------------------------------------------------------------------------------"

while IFS='|' read -r mod method path guards roles _body _param _query _note; do
    mod="$(trim "$mod")"; method="$(trim "$method")"; path="$(trim "$path")"
    guards="$(trim "$guards")"
    # Bỏ header table, separator, dòng prose (chỉ lấy method hợp lệ).
    [[ -z "$mod" || "$mod" == "Module" || "$mod" == *---* ]] && continue
    [[ "$method" != "GET" && "$method" != "POST" && "$method" != "PUT" \
       && "$method" != "DELETE" && "$method" != "PATCH" ]] && continue

    path="${path//\`/}"                              # strip backticks
    path="$(printf '%s' "$path" | sed "s/:[a-zA-Z_]\+/$UUID/g")"  # :param → uuid

    if [[ "$method" == "GET" || "$method" == "DELETE" ]]; then
        out="$(curl -s --max-time 10 -w '\n%{http_code}' -X "$method" "$BASE_URL$path")"
    else
        out="$(curl -s --max-time 10 -w '\n%{http_code}' -X "$method" \
                -H 'Content-Type: application/json' -d '{}' "$BASE_URL$path")"
    fi
    code="$(printf '%s\n' "$out" | tail -1)"
    body="$(printf '%s\n' "$out" | sed '$d')"

    # 404 phân biệt: stub router trống → fallback body "Cannot find <uri>";
    # route tồn tại nhưng resource không có → message riêng (PASS).
    is_stub_404=0
    if [[ "$code" == "404" && "$body" == *"Cannot find"* ]]; then
        is_stub_404=1
    fi

    # OAuth redirect — không JWT được trước khi đăng nhập (xem header script).
    if [[ "$path" == "/auth/google" || "$path" == "/auth/google/callback" ]]; then
        exp="302|503"
        case "$code" in
            302|503)     st="PASS"; pass=$((pass + 1));;
            404)         if [[ "$is_stub_404" == "1" ]]; then st="STUB"; stub=$((stub + 1)); else st="PASS"; pass=$((pass + 1)); fi;;
            429)         st="RATE"; rate=$((rate + 1));;
            *)           st="FAIL"; fail=$((fail + 1));;
        esac
    # GET /tests/quiz/categories: contract ghi AuthGuard nhưng TS (và Rust
    # port) KHÔNG guard — deviation ghi trong modules/tests.rs header.
    elif [[ "$path" == "/tests/quiz/categories" ]]; then
        exp="2xx|400|422"
        case "$code" in
            2*|400|422)  st="PASS"; pass=$((pass + 1));;
            404)         if [[ "$is_stub_404" == "1" ]]; then st="STUB"; stub=$((stub + 1)); else st="PASS"; pass=$((pass + 1)); fi;;
            429)         st="RATE"; rate=$((rate + 1));;
            *)           st="FAIL"; fail=$((fail + 1));;
        esac
    elif [[ "$guards" == *AuthGuard* || "$guards" == *RolesGuard* ]]; then
        exp="401|403"
        case "$code" in
            401|403) st="PASS"; pass=$((pass + 1));;
            404)     if [[ "$is_stub_404" == "1" ]]; then st="STUB"; stub=$((stub + 1)); else st="PASS"; pass=$((pass + 1)); fi;;
            429)     st="RATE"; rate=$((rate + 1));;
            *)       st="FAIL"; fail=$((fail + 1));;
        esac
    else
        exp="2xx|302|400|422"
        case "$code" in
            2*|302|400|422) st="PASS"; pass=$((pass + 1));;
            404)            if [[ "$is_stub_404" == "1" ]]; then st="STUB"; stub=$((stub + 1)); else st="PASS"; pass=$((pass + 1)); fi;;
            429)            st="RATE"; rate=$((rate + 1));;
            *)              st="FAIL"; fail=$((fail + 1));;
        esac
    fi

    printf '%-7s %-46s ->   %-4s [%s] (expect %s)\n' "$method" "$path" "$code" "$st" "$exp"
    sleep 0.15   # giữ dưới rate limit 100 req/60s/IP
done < "$CONTRACT"

echo "------------------------------------------------------------------------------------------------------"
echo "PASS=$pass STUB=$stub RATE=$rate FAIL=$fail"
if [[ "$fail" -gt 0 ]]; then exit 1; fi
