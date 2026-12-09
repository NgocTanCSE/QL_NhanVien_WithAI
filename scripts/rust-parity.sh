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

#
# rust-parity.sh — đối chiếu 118 route trong docs/rust/api-contract.md với
# Rust server (BASE_URL, mặc định http://localhost:8082).
#
# - Parse bảng markdown contract: Module | Method | Path | Guards | Roles |
#   Body | Param | Query | Note.
# - Thay {param} / :param bằng ID mẫu (APP_ID): env APP_ID → psql qua
#   DATABASE_URL nếu có → "00000000-0000-0000-0000-000000000000".
# - Gọi curl tới $BASE_URL; in dòng `METHOD PATH -> HTTP`.
# - Nhận token Bearer qua env TOKEN (nếu đặt) — dùng để test route auth
#   trả 2xx thay vì 401. Không đặt TOKEN → route cần auth trả 401|403
#   vẫn PASS (đúng behavior).
# - Cảnh báo route RAW (Note chứa RAW) — trả bytes/redirect, không envelope.
# - Expected tối thiểu:
#     Guards chứa AuthGuard/RolesGuard (route cần auth)
#         → 401|403 = PASS (không TOKEN) / 2xx|400|422 = PASS (có TOKEN)
#     Guards trống (public)
#         → 2xx|302|400|422 = PASS (RAW redirect → 302; body invalid → 400/422)
#     404 = STUB (route chưa port — module router trống)
#     429 = RATE (vượt rate limit — không tính FAIL)
#     Còn lại = FAIL
#
# Ghi chú:
#   - Public chấp nhận thêm 422: axum 0.8 Json extractor → 422 cho body
#     thiếu field (tương đương 400 validation của BE cũ).
#   - GET /auth/google + /auth/google/callback: OAuth redirect — KHÔNG có
#     JWT trước khi đăng nhập (contract ghi AuthGuard('jwt') là doc quirk).
#     Chấp nhận 302 (redirect) | 503 (Google chưa cấu hình).
#
# Usage:
#   ./scripts/rust-parity.sh             # test server đang chạy sẵn
#   ./scripts/rust-parity.sh --start     # tự start server (cargo) nếu chưa up
#
# Env: BASE_URL (default http://localhost:8082), TOKEN (Bearer), APP_ID,
#      DATABASE_URL (APP_ID/psql + --start), JWT_SECRET (--start).
# Docker (axum serve FE): BASE_URL=http://localhost:8080/api (API nest dưới /api).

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

# ---------------------------------------------------------------------
# ID mẫu cho param (:id, {param}): APP_ID → psql nếu có → zeros.
# ---------------------------------------------------------------------
resolve_app_id() {
    if [[ -n "${APP_ID:-}" ]]; then
        printf '%s' "$APP_ID"
        return
    fi
    if command -v psql >/dev/null 2>&1 && [[ -n "${DATABASE_URL:-}" ]]; then
        local q id
        for q in \
            "SELECT id FROM jobs LIMIT 1" \
            "SELECT id FROM applications LIMIT 1" \
            "SELECT id FROM users LIMIT 1" \
            "SELECT id FROM candidates LIMIT 1" \
            "SELECT id FROM leaves LIMIT 1" \
            "SELECT id FROM payslips LIMIT 1" \
            "SELECT id FROM interviews LIMIT 1" \
            "SELECT id FROM posts LIMIT 1"; do
            id="$(psql "$DATABASE_URL" -tA -c "$q" 2>/dev/null | head -1 | tr -d '[:space:]')"
            if [[ -n "$id" ]]; then
                printf '%s' "$id"
                return
            fi
        done
    fi
    printf '%s' "00000000-0000-0000-0000-000000000000"
}

APP_ID="$(resolve_app_id)"
echo "[parity] BASE_URL=$BASE_URL APP_ID=$APP_ID TOKEN=${TOKEN:+set}${TOKEN:-<unset>}"

AUTH_HEADER=()
if [[ -n "${TOKEN:-}" ]]; then
    AUTH_HEADER=(-H "Authorization: Bearer $TOKEN")
fi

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
    export SERVE_STATIC=false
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

pass=0; stub=0; fail=0; rate=0; raw=0
printf '%-7s %-46s %-4s  %s\n' "METHOD" "PATH" "HTTP" "STATUS"
printf '%s\n' "------------------------------------------------------------------------------------------------------"

while IFS='|' read -r mod method path guards roles _body _param _query note; do
    mod="$(trim "$mod")"; method="$(trim "$method")"; path="$(trim "$path")"
    guards="$(trim "$guards")"; note="$(trim "$note")"
    # Bỏ header table, separator, dòng prose (chỉ lấy method hợp lệ).
    [[ -z "$mod" || "$mod" == "Module" || "$mod" == *---* ]] && continue
    [[ "$method" != "GET" && "$method" != "POST" && "$method" != "PUT" \
       && "$method" != "DELETE" && "$method" != "PATCH" ]] && continue

    path="${path//\`/}"                              # strip backticks
    path="${path//\{[a-zA-Z_]\+\}/$APP_ID}"          # {param} → APP_ID
    path="$(printf '%s' "$path" | sed "s/:[a-zA-Z_]\+/$APP_ID/g")"  # :param → APP_ID

    # RAW route (trả bytes/redirect, không envelope) → cảnh báo.
    is_raw=0
    [[ "$note" == *RAW* ]] && { is_raw=1; raw=$((raw + 1)); }

    if [[ "$method" == "GET" || "$method" == "DELETE" ]]; then
        out="$(curl -s --max-time 10 -w '\n%{http_code}' "${AUTH_HEADER[@]}" -X "$method" "$BASE_URL$path")"
    else
        out="$(curl -s --max-time 10 -w '\n%{http_code}' "${AUTH_HEADER[@]}" \
                -X "$method" -H 'Content-Type: application/json' -d '{}' "$BASE_URL$path")"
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
        # Có TOKEN: route auth hoạt động → 2xx/400/422; thiếu TOKEN → 401/403.
        if [[ -n "${TOKEN:-}" ]]; then
            exp="2xx|400|422"
            case "$code" in
                2*|400|422) st="PASS"; pass=$((pass + 1));;
                404)        if [[ "$is_stub_404" == "1" ]]; then st="STUB"; stub=$((stub + 1)); else st="PASS"; pass=$((pass + 1)); fi;;
                429)        st="RATE"; rate=$((rate + 1));;
                *)          st="FAIL"; fail=$((fail + 1));;
            esac
        else
            exp="401|403"
            case "$code" in
                401|403) st="PASS"; pass=$((pass + 1));;
                404)     if [[ "$is_stub_404" == "1" ]]; then st="STUB"; stub=$((stub + 1)); else st="PASS"; pass=$((pass + 1)); fi;;
                429)     st="RATE"; rate=$((rate + 1));;
                *)       st="FAIL"; fail=$((fail + 1));;
            esac
        fi
    else
        exp="2xx|302|400|422"
        case "$code" in
            2*|302|400|422) st="PASS"; pass=$((pass + 1));;
            404)            if [[ "$is_stub_404" == "1" ]]; then st="STUB"; stub=$((stub + 1)); else st="PASS"; pass=$((pass + 1)); fi;;
            429)            st="RATE"; rate=$((rate + 1));;
            *)              st="FAIL"; fail=$((fail + 1));;
        esac
    fi

    raw_flag=""
    [[ "$is_raw" == "1" ]] && raw_flag=" !RAW"
    printf '%-7s %-46s ->   %-4s [%s]%s (expect %s)\n' "$method" "$path" "$code" "$st" "$raw_flag" "$exp"
    sleep 0.15   # giữ dưới rate limit 100 req/60s/IP
done < "$CONTRACT"

echo "------------------------------------------------------------------------------------------------------"
echo "PASS=$pass STUB=$stub RATE=$rate RAW=$raw FAIL=$fail"
if [[ "$raw" -gt 0 ]]; then
    echo "NOTE: $raw route RAW (bytes/redirect, không envelope) — đối chiếu visual thủ công."
fi
if [[ "$fail" -gt 0 ]]; then exit 1; fi
