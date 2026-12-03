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
