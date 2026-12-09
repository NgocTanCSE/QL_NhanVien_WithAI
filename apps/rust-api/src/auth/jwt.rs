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

use jsonwebtoken::{
    decode as jwt_decode, encode as jwt_encode, Algorithm, DecodingKey, EncodingKey, Header,
    Validation,
};
use serde::{Deserialize, Serialize};

/// JWT claims (HS256): {sub, email, role, exp} — role là string (ADMIN/HR/INTERVIEWER/EMPLOYEE/CANDIDATE).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Claims {
    pub sub: String,
    pub email: String,
    pub role: String,
    pub exp: usize,
}

/// Encode JWT cho user. `days` = ngày hết hạn (từ JWT_EXPIRES_IN, mặc định 7).
pub fn encode(
    sub: &str,
    email: &str,
    role: &str,
    secret: &str,
    days: usize,
) -> Result<String, jsonwebtoken::errors::Error> {
    let exp = chrono::Utc::now()
        .checked_add_signed(chrono::TimeDelta::days(days as i64))
        .map(|d| d.timestamp() as usize)
        .unwrap_or(usize::MAX);
    let claims = Claims {
        sub: sub.to_string(),
        email: email.to_string(),
        role: role.to_string(),
        exp,
    };
    let key = EncodingKey::from_secret(secret.as_bytes())?;
    jwt_encode(&Header::new(Algorithm::HS256), &claims, &key)
}

/// Decode + validate JWT (HS256, validate exp).
pub fn decode(token: &str, secret: &str) -> Result<Claims, jsonwebtoken::errors::Error> {
    let mut validation = Validation::new(Algorithm::HS256);
    validation.validate_exp = true;
    let key = DecodingKey::from_secret(secret.as_bytes())?;
    let data = jwt_decode::<Claims>(token, &key, &validation)?;
    // jsonwebtoken 12 không tự từ chối exp quá khứ trong mọi cấu hình → check thủ công.
    if data.claims.exp < chrono::Utc::now().timestamp() as usize {
        return Err(jsonwebtoken::errors::Error::from(
            jsonwebtoken::errors::ErrorKind::ExpiredSignature,
        ));
    }
    Ok(data.claims)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn jwt_roundtrip() {
        let token = encode("u-1", "admin@ats.com", "ADMIN", "test-secret", 7).expect("encode");
        assert!(!token.is_empty());
        let claims = decode(&token, "test-secret").expect("decode");
        assert_eq!(claims.sub, "u-1");
        assert_eq!(claims.email, "admin@ats.com");
        assert_eq!(claims.role, "ADMIN");
        assert!(claims.exp > chrono::Utc::now().timestamp() as usize);
    }

    #[test]
    fn jwt_reject_wrong_secret() {
        let token = encode("u-1", "a@b.c", "HR", "secret-a", 7).expect("encode");
        assert!(decode(&token, "secret-b").is_err());
    }

    #[test]
    fn jwt_reject_expired() {
        // Tạo token thủ công với exp quá khứ.
        let claims = Claims {
            sub: "u-1".into(),
            email: "a@b.c".into(),
            role: "HR".into(),
            exp: (chrono::Utc::now().timestamp() - 10) as usize,
        };
        // Encode trực tiếp claims đã sửa exp (quá khứ):
        let token = encode_claims(&claims, "secret");
        assert!(decode(&token, "secret").is_err());
    }

    fn encode_claims(claims: &Claims, secret: &str) -> String {
        use jsonwebtoken::{encode as jwt_encode_inner, Algorithm, EncodingKey, Header};
        let key = EncodingKey::from_secret(secret.as_bytes()).expect("key");
        jwt_encode_inner(&Header::new(Algorithm::HS256), claims, &key).expect("encode direct")
    }
}
