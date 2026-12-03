//! Stub employees — R2 sẽ implement theo `apps/backend/src/modules/employees/*` + docs/rust/api-contract.md.
use axum::Router;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
}
