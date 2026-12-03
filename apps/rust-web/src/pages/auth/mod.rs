//! Auth/static pages — port từ stack FE cũ (login giữ ở pages/login.rs).
pub mod auth_callback;
pub mod cookies;
pub mod forgot_password;
pub mod privacy;
pub mod reset_password;
pub mod terms;
pub mod verify_email;
pub mod verify_pending;

pub use auth_callback::*;
pub use cookies::*;
pub use forgot_password::*;
pub use privacy::*;
pub use reset_password::*;
pub use terms::*;
pub use verify_email::*;
pub use verify_pending::*;
