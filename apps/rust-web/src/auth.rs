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

//! Auth store (port use-auth.ts + localStorage `ats_user`).
//! `ats_user` = {id, email, role} (giống payload JWT {sub,email,role}).

use serde_json::{json, Value};

fn storage() -> Option<web_sys::Storage> {
    web_sys::window()?.local_storage().ok()?
}

/// Lưu user vào localStorage sau khi đăng nhập thành công.
pub fn store_user(user: &Value) {
    if let Some(s) = storage() {
        let _ = s.set_item("ats_user", &user.to_string());
    }
}

/// Đọc user từ localStorage (nếu JSON hỏng → None).
pub fn load_user() -> Option<Value> {
    let raw = storage()?.get_item("ats_user").ok()??;
    serde_json::from_str(&raw).ok()
}

/// Xóa user khỏi localStorage (dùng khi 401 hoặc logout).
pub fn clear_user() {
    if let Some(s) = storage() {
        let _ = s.remove_item("ats_user");
        let _ = s.remove_item("ats_access_token");
    }
}

/// Build giá trị ats_user từ payload JWT (dùng ở /auth/callback).
/// JWT payload là segment thứ 2, base64url-encoded.
pub fn user_from_jwt_payload(payload: &Value) -> Value {
    json!({
        "id": payload.get("sub").and_then(|v| v.as_str()).unwrap_or(""),
        "email": payload.get("email").and_then(|v| v.as_str()).unwrap_or(""),
        "role": payload.get("role").and_then(|v| v.as_str()).unwrap_or(""),
    })
}
