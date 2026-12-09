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
