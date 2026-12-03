//! Stub tests — R2 sẽ implement theo `apps/backend/src/modules/tests/*` + docs/rust/api-contract.md.
use axum::Router;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
}
