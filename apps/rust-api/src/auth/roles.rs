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

//! Role guard — tương đương `RolesGuard` + `@Roles(...)` của BE cũ.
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
