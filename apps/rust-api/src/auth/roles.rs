//! Role guard — tương đương `RolesGuard` + `@Roles(...)` của NestJS.
//! So khớp EXACT chuỗi role trong JWT claims (CANDIDATE không thuộc UserRole).

use crate::auth::extractor::AuthUser;
use crate::error::AppError;

pub fn require_role(user: &AuthUser, allowed: &[&str]) -> Result<(), AppError> {
    if allowed.iter().any(|r| *r == user.role) {
        Ok(())
    } else {
        Err(AppError::forbidden(
            "Ban khong co quyen thuc hien thao tac nay",
        ))
    }
}
