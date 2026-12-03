//! Hash/verify mật khẩu bằng bcrypt (port từ auth.service dùng bcrypt cost 10;
//! ở đây dùng 12 như spec R1-A1).

use crate::error::AppError;

pub fn hash(password: &str) -> Result<String, AppError> {
    bcrypt::hash(password, 12).map_err(|e| AppError::internal(e.to_string()))
}

pub fn verify(password: &str, hash: &str) -> Result<bool, AppError> {
    if hash.is_empty() {
        return Ok(false);
    }
    bcrypt::verify(password, hash).map_err(|e| AppError::internal(e.to_string()))
}
