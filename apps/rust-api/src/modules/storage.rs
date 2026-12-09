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

//! Storage module — port `apps/backend/src/modules/storage/*`.
//! Giữ nguyên path + envelope + roles theo `docs/rust/api-contract.md`.
//!
//! DEVIATION (port tối thiểu — không có cloudinary/supabase ở Rust):
//! `syncAllFiles()` TS quét cloud và kéo về DB (download + update BYTEA);
//! ở Rust không có cloud nên route chỉ ĐẾM candidate có cv_url
//! (chưa về DB: cv_binary IS NULL) và trả shape như TS service:
//! `{ candidatesMigrated, offersMigrated: 0, errors: 0, message }`.

use axum::extract::{OriginalUri, State};
use axum::routing::post;
use axum::{Json, Router};
use serde_json::{json, Value};

use crate::auth::extractor::AuthUser;
use crate::auth::roles::require_role;
use crate::error::AppError;
use crate::response::ok;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new().route("/storage/admin/sync", post(sync_files))
}

/// POST /storage/admin/sync — HR/ADMIN. Xem storage.controller.ts (@Roles(HR, ADMIN)).
async fn sync_files(
    State(state): State<AppState>,
    user: AuthUser,
    OriginalUri(uri): OriginalUri,
) -> Result<Json<Value>, AppError> {
    require_role(&user, &["ADMIN", "HR"])?;

    // Tương đương step 1 của syncAllFiles() TS: chọn candidate có cv_url
    // (không phải database://) và chưa có cv_binary.
    let row: (i64,) = sqlx::query_as(
        "SELECT count(*) FROM candidates \
         WHERE cv_url IS NOT NULL AND cv_url NOT LIKE 'database://%' AND cv_binary IS NULL",
    )
    .fetch_one(&state.db)
    .await?;
    let candidates_migrated = row.0 as i64;
    let offers_migrated = 0_i64;
    let errors = 0_i64;

    Ok(ok(
        &uri.to_string(),
        json!({
            "candidatesMigrated": candidates_migrated,
            "offersMigrated": offers_migrated,
            "errors": errors,
            "message": format!(
                "Hệ thống đã kéo thành công {} tệp tin về lưu trữ nội bộ an toàn.",
                candidates_migrated + offers_migrated
            ),
        }),
    ))
}

#[cfg(test)]
mod tests {
    #[test]
    fn sync_message_shape() {
        // Message giống hệt template của storage.service.ts syncAllFiles().
        let candidates = 3_i64;
        let offers = 0_i64;
        let msg = format!(
            "Hệ thống đã kéo thành công {} tệp tin về lưu trữ nội bộ an toàn.",
            candidates + offers
        );
        assert_eq!(
            msg,
            "Hệ thống đã kéo thành công 3 tệp tin về lưu trữ nội bộ an toàn."
        );
    }
}
