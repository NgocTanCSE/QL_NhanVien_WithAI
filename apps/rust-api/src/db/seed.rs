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

//! Port 1:1 `packages/db/prisma/seed.ts` sang sqlx runtime query.
//! - INSERT bằng `sqlx::query` + `.bind()` (CẤM macro `query!`).
//! - Id = `Uuid::new_v4()`; bcrypt cost 12 (seed.ts dùng 10 — theo yêu cầu R1-A2).
//! - Toàn bộ chạy trong 1 transaction: fail ở bước nào → rollback.
//! - Từng block giữ guard "nếu đã có dữ liệu thì bỏ qua" như seed.ts
//!   (findUnique email/title, findFirst → check EXISTS).

use anyhow::{Context, Result};
use sqlx::{PgPool, Postgres, Transaction};
use uuid::Uuid;

use crate::db::models::enums as E;

fn new_id() -> String {
    Uuid::new_v4().to_string()
}

fn now() -> chrono::NaiveDateTime {
    chrono::Utc::now().naive_utc()
}

fn env_or(key: &str, default: &str) -> String {
    std::env::var(key).unwrap_or_else(|_| default.to_string())
}

fn hash_pw(password: &str) -> Result<String> {
    bcrypt::hash(password, 12).context("bcrypt hash failed")
}

/// Tìm user theo email; nếu chưa có thì tạo mới (port `findUnique` + `create`).
async fn ensure_user(
    tx: &mut Transaction<'_, Postgres>,
    email: &str,
    password: &str,
    role: &str,
    full_name: Option<&str>,
) -> Result<String> {
    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM users WHERE email = $1")
        .bind(email)
        .fetch_optional(&mut **tx)
        .await?;
    if let Some((id,)) = existing {
        return Ok(id);
    }
    let id = new_id();
    let password_hash = hash_pw(password)?;
    sqlx::query(
        "INSERT INTO users (id, email, password_hash, role, full_name, created_at, updated_at) \
         VALUES ($1, $2, $3, $4::text::\"UserRole\", $5, $6, $6)",
    )
    .bind(&id)
    .bind(email)
    .bind(&password_hash)
    .bind(role)
    .bind(full_name)
    .bind(now())
    .execute(&mut **tx)
    .await?;
    println!("User created: {email} ({role})");
    Ok(id)
}

/// Tìm job theo title; nếu chưa có thì tạo (port seed.ts 3 jobs mẫu).
#[allow(clippy::too_many_arguments)]
async fn ensure_job(
    tx: &mut Transaction<'_, Postgres>,
    created_by: &str,
    title: &str,
    description: &str,
    salary_min: f64,
    salary_max: f64,
    department: &str,
    headcount: i32,
    status: &str,
    is_featured: bool,
) -> Result<String> {
    let existing: Option<(String,)> =
        sqlx::query_as("SELECT id FROM job_postings WHERE title = $1")
            .bind(title)
            .fetch_optional(&mut **tx)
            .await?;
    if let Some((id,)) = existing {
        return Ok(id);
    }
    let id = new_id();
    sqlx::query(
        "INSERT INTO job_postings \
         (id, title, description, salary_min, salary_max, department, headcount, status, \
          is_featured, created_by_id, created_at, updated_at) \
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::text::\"JobStatus\", $9, $10, $11, $11)",
    )
    .bind(&id)
    .bind(title)
    .bind(description)
    .bind(salary_min)
    .bind(salary_max)
    .bind(department)
    .bind(headcount)
    .bind(status)
    .bind(is_featured)
    .bind(created_by)
    .bind(now())
    .execute(&mut **tx)
    .await?;
    println!("Job created: {title}");
    Ok(id)
}

/// Tìm candidate theo email; nếu chưa có thì tạo (fullName = tên viết hoa chữ cái đầu).
async fn ensure_candidate(tx: &mut Transaction<'_, Postgres>, email: &str) -> Result<String> {
    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM candidates WHERE email = $1")
        .bind(email)
        .fetch_optional(&mut **tx)
        .await?;
    if let Some((id,)) = existing {
        return Ok(id);
    }
    let local = email.split('@').next().unwrap_or(email);
    let mut full_name = String::new();
    for (i, ch) in local.chars().enumerate() {
        if i == 0 {
            for c in ch.to_uppercase() {
                full_name.push(c);
            }
        } else {
            full_name.push(ch);
        }
    }
    let id = new_id();
    let skills = sqlx::types::Json(serde_json::json!(["JavaScript", "TypeScript", "React"]));
    sqlx::query(
        "INSERT INTO candidates \
         (id, full_name, phone, email, skills, source, is_email_verified, created_at, updated_at) \
         VALUES ($1, $2, $3, $4, $5, $6::text::\"CandidateSource\", true, $7, $7)",
    )
    .bind(&id)
    .bind(&full_name)
    .bind("0901234567")
    .bind(email)
    .bind(&skills)
    .bind(E::CANDIDATE_SOURCE_DIRECT)
    .bind(now())
    .execute(&mut **tx)
    .await?;
    println!("Candidate ensured: {email}");
    Ok(id)
}

/// Tìm post theo title; nếu chưa có thì tạo.
#[allow(clippy::too_many_arguments)]
async fn ensure_post(
    tx: &mut Transaction<'_, Postgres>,
    title: &str,
    content: &str,
    excerpt: Option<&str>,
    category: &str,
    status: &str,
    author_id: &str,
    published_at: Option<chrono::NaiveDateTime>,
) -> Result<()> {
    let existing: Option<(String,)> = sqlx::query_as("SELECT id FROM posts WHERE title = $1")
        .bind(title)
        .fetch_optional(&mut **tx)
        .await?;
    if existing.is_some() {
        return Ok(());
    }
    let id = new_id();
    sqlx::query(
        "INSERT INTO posts \
         (id, title, content, excerpt, category, status, author_id, published_at, created_at, updated_at) \
         VALUES ($1, $2, $3, $4, $5, $6::text::\"PostStatus\", $7, $8, $9, $9)",
    )
    .bind(&id)
    .bind(title)
    .bind(content)
    .bind(excerpt)
    .bind(category)
    .bind(status)
    .bind(author_id)
    .bind(published_at)
    .bind(now())
    .execute(&mut **tx)
    .await?;
    println!("Post created: {title}");
    Ok(())
}

/// Chèn 15 câu quiz (5 frontend + 5 backend + 5 general) — chỉ khi chưa có câu nào.
async fn seed_quiz(tx: &mut Transaction<'_, Postgres>) -> Result<()> {
    let has_frontend: Option<(i32,)> =
        sqlx::query_as("SELECT 1 FROM quiz_questions WHERE category = 'frontend' LIMIT 1")
            .fetch_optional(&mut **tx)
            .await?;
    if has_frontend.is_some() {
        return Ok(());
    }

    // (category, question, options, correct_answer, explanation) — dữ liệu y hệt seed.ts
    let questions: [(&str, &str, [&str; 4], i32, &str); 15] = [
        (
            "frontend",
            "React hook nào được sử dụng để tối ưu hóa việc render lại component khi props không thay đổi?",
            ["useMemo", "useCallback", "React.memo", "useReducer"],
            2,
            "React.memo là HOC, không phải hook. Nhưng trong context này, React.memo là câu trả lời đúng nhất.",
        ),
        (
            "frontend",
            "Trong TypeScript, type nào cho phép tạo type mới từ một type đã có?",
            ["Partial<T>", "Pick<T, K>", "Omit<T, K>", "Cả ba đều đúng"],
            3,
            "Cả Partial, Pick và Omit đều có thể tạo type mới từ type đã có.",
        ),
        (
            "frontend",
            "Khi nào useEffect callback được gọi trong React?",
            ["Chỉ khi component mount", "Mỗi khi component render", "Khi dependency thay đổi (hoặc mount nếu không có dep)", "Chỉ khi state thay đổi"],
            2,
            "useEffect chạy khi dependency thay đổi, hoặc chỉ một lần khi mount nếu không có dependency.",
        ),
        (
            "frontend",
            "Trong Dioxus 0.6, macro nào dùng để khai báo component?",
            ["#[component]", "#[derive(Component)]", "#[component_macro]", "component!"],
            0,
            "#[component] đánh dấu hàm Rust là component Dioxus; hàm trả về Element.",
        ),
        (
            "frontend",
            "Hook nào trong React cho phép truy cập DOM trực tiếp?",
            ["useState", "useEffect", "useRef", "useContext"],
            2,
            "useRef trả về một ref object có thể dùng để truy cập DOM element.",
        ),
        (
            "backend",
            "Trong axum, extractor dùng để làm gì?",
            ["Trích xuất dữ liệu từ request", "Render template", "Quản lý migration", "Nén response"],
            0,
            "Extractor (Json, Query, Path, State...) lấy dữ liệu từ request để truyền vào handler.",
        ),
        (
            "backend",
            "Trong Node.js, Event Loop xử lý tasks theo thứ tự nào?",
            ["Timers - I/O - Check - Close", "I/O - Timers - Check - Close", "Check - Timers - I/O - Close", "Close - Check - Timers - I/O"],
            0,
            "Event Loop xử lý theo thứ tự: Timers, I/O callbacks, Idle/Prepare, Check, Close callbacks.",
        ),
        (
            "backend",
            "Prisma ORM dùng để làm gì?",
            ["Frontend routing", "Database ORM cho Node.js/TypeScript", "UI component library", "Testing framework"],
            1,
            "Prisma là ORM dành cho Node.js/TypeScript, giúp kết nối và quản lý database.",
        ),
        (
            "backend",
            "JWT token gồm mấy phần chính?",
            ["2: Header và Payload", "3: Header, Payload, Signature", "2: Token và Secret", "4: Header, Payload, Signature, Expiry"],
            1,
            "JWT gồm 3 phần: Header (thông tin algorithm), Payload (data), Signature (xác thực).",
        ),
        (
            "backend",
            "Trong axum, middleware dùng để làm gì?",
            ["Xử lý request/response theo chuỗi", "Định nghĩa database schema", "Tạo WASM component", "Chạy cron job"],
            0,
            "Middleware chạy trước/sau handler để xử lý cross-cutting concerns như auth, log, rate-limit.",
        ),
        (
            "general",
            "Git command nào dùng để tạo nhánh mới và chuyển sang nhánh đó?",
            ["git branch", "git checkout -b", "git switch", "git init"],
            1,
            "git checkout -b tạo nhánh mới và chuyển sang nhánh đó ngay lập tức.",
        ),
        (
            "general",
            "Trong OOP, tính chất nào cho phép class con kế từ class cha?",
            ["Encapsulation", "Inheritance", "Polymorphism", "Abstraction"],
            1,
            "Inheritance là tính chất cho phép class con kế thừa từ class cha.",
        ),
        (
            "general",
            "Docker container khác gì với virtual machine?",
            ["Container nặng hơn VM", "Container dùng chung host OS, nhẹ hơn", "VM chạy nhanh hơn container", "Không có sự khác biệt"],
            1,
            "Container dùng chung host OS nên nhẹ hơn và chạy nhanh hơn VM.",
        ),
        (
            "general",
            "HTTP method nào an toàn nhất để lấy dữ liệu từ server?",
            ["POST", "GET", "DELETE", "PUT"],
            1,
            "GET là HTTP method an toàn nhất để lấy dữ liệu, không thay đổi trạng thái server.",
        ),
        (
            "general",
            "CI/CD trong DevOps nghĩa là gì?",
            ["Continuous Integration / Continuous Deployment", "Code Integration / Code Delivery", "Custom Integration / Custom Deployment", "Central Integration / Central Delivery"],
            0,
            "CI/CD là Continuous Integration (tích hợp liên tục) và Continuous Deployment (phát triển liên tục).",
        ),
    ];

    for (category, question, options, correct_answer, explanation) in questions {
        let options = sqlx::types::Json(serde_json::json!(options));
        sqlx::query(
            "INSERT INTO quiz_questions (id, category, question, options, \"correctAnswer\", explanation, created_at) \
             VALUES ($1, $2, $3, $4, $5, $6, $7)",
        )
        .bind(new_id())
        .bind(category)
        .bind(question)
        .bind(&options)
        .bind(correct_answer)
        .bind(explanation)
        .bind(now())
        .execute(&mut **tx)
        .await?;
    }
    println!("Quiz questions seeded");
    Ok(())
}

/// Seed toàn bộ — 1 transaction, port thứ tự seed.ts.
pub async fn seed_all(pool: &PgPool) -> Result<()> {
    let mut tx = pool.begin().await.context("begin transaction")?;

    // ---- 4 persona user (password123; env override cho hr/interviewer/employee) ----
    let admin_id = ensure_user(
        &mut tx,
        "admin@ats.com",
        "password123",
        E::USER_ROLE_ADMIN,
        Some("Hệ Thống Admin"),
    )
    .await?;
    let hr_id = ensure_user(
        &mut tx,
        "hr@example.com",
        &env_or("SEED_HR_PASSWORD", "password123"),
        E::USER_ROLE_HR,
        Some("HR Manager"),
    )
    .await?;
    let interviewer_id = ensure_user(
        &mut tx,
        "interviewer@example.com",
        &env_or("SEED_INTERVIEWER_PASSWORD", "password123"),
        E::USER_ROLE_INTERVIEWER,
        Some("Interviewer User"),
    )
    .await?;
    let emp_id = ensure_user(
        &mut tx,
        "employee@example.com",
        &env_or("SEED_EMPLOYEE_PASSWORD", "password123"),
        E::USER_ROLE_EMPLOYEE,
        Some("John Doe"),
    )
    .await?;

    // ---- EmployeeProfile EMP-0001 (baseSalary 15.000.000) ----
    let profile_exists: Option<(String,)> =
        sqlx::query_as("SELECT user_id FROM employee_profiles WHERE employee_code = 'EMP-0001'")
            .fetch_optional(&mut *tx)
            .await?;
    if profile_exists.is_none() {
        let join_date = now();
        sqlx::query(
            "INSERT INTO employee_profiles \
             (id, user_id, employee_code, department, position, base_salary, join_date, created_at, updated_at) \
             VALUES ($1, $2, $3, $4, $5, $6, $7, $7, $7)",
        )
        .bind(new_id())
        .bind(&emp_id)
        .bind("EMP-0001")
        .bind("IT")
        .bind("Software Engineer")
        .bind(15_000_000.0f64)
        .bind(join_date)
        .execute(&mut *tx)
        .await?;
        println!("Employee user and profile created: employee@example.com");
    }

    // ---- Jobs (seed.ts có 3 jobs mẫu) ----
    let job1 = ensure_job(
        &mut tx,
        &admin_id,
        "Software Engineer",
        "<p>Join our tech team to build amazing products.</p>",
        15_000_000.0,
        25_000_000.0,
        "Engineering",
        3,
        E::JOB_STATUS_OPEN,
        true,
    )
    .await?;
    ensure_job(
        &mut tx,
        &admin_id,
        "Product Manager",
        "<p>Lead product strategy and execution.</p>",
        18_000_000.0,
        25_000_000.0,
        "Product",
        1,
        E::JOB_STATUS_OPEN,
        false,
    )
    .await?;
    ensure_job(
        &mut tx,
        &admin_id,
        "UI/UX Designer",
        "<p>Design beautiful and intuitive user interfaces.</p>",
        12_000_000.0,
        18_000_000.0,
        "Design",
        2,
        E::JOB_STATUS_OPEN,
        true,
    )
    .await?;

    // ---- Candidates + Applications (aiMatchingScore để NULL) ----
    let candidate_emails = [
        "alice@example.com",
        "bob@example.com",
        "charlie@example.com",
        "diana@example.com",
        "eve@example.com",
    ];
    let mut candidate_ids = Vec::with_capacity(candidate_emails.len());
    for email in candidate_emails {
        candidate_ids.push(ensure_candidate(&mut tx, email).await?);
    }

    let statuses = [
        E::APPLICATION_STATUS_NEW,
        E::APPLICATION_STATUS_SCREENING,
        E::APPLICATION_STATUS_INTERVIEW,
        E::APPLICATION_STATUS_OFFER,
        E::APPLICATION_STATUS_HIRED,
    ];
    for (i, cand_id) in candidate_ids.iter().enumerate() {
        let status = statuses[i % statuses.len()];
        let exists: Option<(String,)> =
            sqlx::query_as("SELECT id FROM applications WHERE candidate_id = $1 AND job_id = $2")
                .bind(cand_id)
                .bind(&job1)
                .fetch_optional(&mut *tx)
                .await?;
        if exists.is_some() {
            continue;
        }
        let app_id = new_id();
        let applied_at = now();
        sqlx::query(
            "INSERT INTO applications \
             (id, candidate_id, job_id, status, is_talent_pool, applied_at, last_action_at, updated_at) \
             VALUES ($1, $2, $3, $4::text::\"ApplicationStatus\", false, $5, $5, $5)",
        )
        .bind(&app_id)
        .bind(cand_id)
        .bind(&job1)
        .bind(status)
        .bind(applied_at)
        .execute(&mut *tx)
        .await?;

        if status == E::APPLICATION_STATUS_INTERVIEW
            || status == E::APPLICATION_STATUS_OFFER
            || status == E::APPLICATION_STATUS_HIRED
        {
            let interview_id = new_id();
            let scheduled_at = applied_at + chrono::Duration::days((i + 1) as i64);
            let interview_status = if i == 4 {
                E::INTERVIEW_STATUS_COMPLETED
            } else {
                E::INTERVIEW_STATUS_SCHEDULED
            };
            sqlx::query(
                "INSERT INTO interviews \
                 (id, application_id, title, scheduled_at, format, status, created_at) \
                 VALUES ($1, $2, $3, $4, $5::text::\"InterviewFormat\", $6::text::\"InterviewStatus\", $7)",
            )
            .bind(&interview_id)
            .bind(&app_id)
            .bind("Phỏng vấn vòng 1")
            .bind(scheduled_at)
            .bind(E::INTERVIEW_FORMAT_ONLINE)
            .bind(interview_status)
            .bind(now())
            .execute(&mut *tx)
            .await?;
            sqlx::query(
                "INSERT INTO interviewer_assignments (interview_id, user_id, is_primary_interviewer) \
                 VALUES ($1, $2, true)",
            )
            .bind(&interview_id)
            .bind(&interviewer_id)
            .execute(&mut *tx)
            .await?;
        }

        if status == E::APPLICATION_STATUS_OFFER || status == E::APPLICATION_STATUS_HIRED {
            let offer_status = if i == 4 {
                E::OFFER_STATUS_ACCEPTED
            } else {
                E::OFFER_STATUS_PENDING
            };
            sqlx::query(
                "INSERT INTO offers \
                 (id, application_id, salary_offered, benefits, status, created_at, updated_at) \
                 VALUES ($1, $2, $3, $4, $5::text::\"OfferStatus\", $6, $6)",
            )
            .bind(new_id())
            .bind(&app_id)
            .bind(20_000_000.0f64)
            .bind("Health insurance, 13th month salary")
            .bind(offer_status)
            .bind(now())
            .execute(&mut *tx)
            .await?;
        }
    }
    println!("Applications with interviews and offers created");

    // ---- Posts (3) ----
    ensure_post(
        &mut tx,
        "Welcome to ATS Premium",
        "<p>Welcome to our new ATS recruitment platform.</p>",
        None,
        "announcement",
        E::POST_STATUS_PUBLISHED,
        &admin_id,
        Some(now()),
    )
    .await?;
    ensure_post(&mut tx, "Chính sách làm việc từ xa", "<p>Chính sách làm việc từ xa mới có hiệu lực từ tháng sau. Nhân viên được phép làm việc từ xa 3 ngày/tuần.</p>", Some("Chính sách mới về làm việc từ xa"), "policy", E::POST_STATUS_PUBLISHED, &admin_id, Some(now())).await?;
    ensure_post(
        &mut tx,
        "Kết quả Q3/2024",
        "<p>Chúc mừng toàn thể nhân viên đã hoàn thành xuất sắc quý 3 năm 2024.</p>",
        None,
        "announcement",
        E::POST_STATUS_DRAFT,
        &hr_id,
        None,
    )
    .await?;

    // ---- Quiz 15 câu ----
    seed_quiz(&mut tx).await?;

    // ---- Leaves (2) — guard: chưa có leave nào ----
    let has_leave: Option<(i32,)> = sqlx::query_as("SELECT 1 FROM leave_requests LIMIT 1")
        .fetch_optional(&mut *tx)
        .await?;
    if has_leave.is_none() {
        let d = |m, d| {
            chrono::NaiveDate::from_ymd_opt(2024, m, d)
                .unwrap()
                .and_hms_opt(0, 0, 0)
                .unwrap()
        };
        sqlx::query(
            "INSERT INTO leave_requests \
             (id, user_id, start_date, end_date, reason, type, status, approved_by_id, created_at, updated_at) \
             VALUES ($1, $2, $3, $4, $5, $6::text::\"LeaveType\", $7::text::\"LeaveStatus\", $8, $9, $9)",
        )
        .bind(new_id())
        .bind(&emp_id)
        .bind(d(12, 23))
        .bind(d(12, 25))
        .bind("Nghỉ phép cuối năm")
        .bind(E::LEAVE_TYPE_ANNUAL)
        .bind(E::LEAVE_STATUS_PENDING)
        .bind(Option::<String>::None)
        .bind(now())
        .execute(&mut *tx)
        .await?;
        sqlx::query(
            "INSERT INTO leave_requests \
             (id, user_id, start_date, end_date, reason, type, status, approved_by_id, created_at, updated_at) \
             VALUES ($1, $2, $3, $4, $5, $6::text::\"LeaveType\", $7::text::\"LeaveStatus\", $8, $9, $9)",
        )
        .bind(new_id())
        .bind(&emp_id)
        .bind(d(11, 15))
        .bind(d(11, 15))
        .bind("Khám sức khỏe định kỳ")
        .bind(E::LEAVE_TYPE_SICK)
        .bind(E::LEAVE_STATUS_APPROVED)
        .bind(Some(hr_id.clone()))
        .bind(now())
        .execute(&mut *tx)
        .await?;
        println!("Leave requests seeded");
    }

    // ---- Payslips (2) — guard: chưa có payslip nào ----
    let has_payslip: Option<(i32,)> = sqlx::query_as("SELECT 1 FROM payslips LIMIT 1")
        .fetch_optional(&mut *tx)
        .await?;
    if has_payslip.is_none() {
        sqlx::query(
            "INSERT INTO payslips \
             (id, user_id, month, year, base_salary, bonus, deductions, net_salary, status, processed_by, created_at, updated_at) \
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11)",
        )
        .bind(new_id())
        .bind(&emp_id)
        .bind(11i32)
        .bind(2024i32)
        .bind(15_000_000.0f64)
        .bind(1_000_000.0f64)
        .bind(500_000.0f64)
        .bind(15_500_000.0f64)
        .bind("PAID")
        .bind(Some(hr_id.clone()))
        .bind(now())
        .execute(&mut *tx)
        .await?;
        sqlx::query(
            "INSERT INTO payslips \
             (id, user_id, month, year, base_salary, bonus, deductions, net_salary, status, processed_by, created_at, updated_at) \
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11)",
        )
        .bind(new_id())
        .bind(&emp_id)
        .bind(12i32)
        .bind(2024i32)
        .bind(15_000_000.0f64)
        .bind(0.0f64)
        .bind(500_000.0f64)
        .bind(14_500_000.0f64)
        .bind("DRAFT")
        .bind(Some(hr_id.clone()))
        .bind(now())
        .execute(&mut *tx)
        .await?;
        println!("Payslips seeded");
    }

    // ---- Onboarding tasks (4) — guard: chưa có task nào ----
    let has_onboarding: Option<(i32,)> = sqlx::query_as("SELECT 1 FROM onboarding_tasks LIMIT 1")
        .fetch_optional(&mut *tx)
        .await?;
    if has_onboarding.is_none() {
        let tasks = [
            (
                "Hoàn thành hồ sơ nhân sự",
                Some("Điền đầy đủ thông tin cá nhân"),
                true,
            ),
            (
                "Tham gia orientation",
                Some("Buổi giới thiệu công ty và đội ngũ"),
                true,
            ),
            (
                "Setup email và tools",
                Some("Cấu hình email, Slack, và các tool làm việc"),
                false,
            ),
            ("Meeting với team", Some("Gặp gỡ team và mentor"), false),
        ];
        for (title, description, is_completed) in tasks {
            sqlx::query(
                "INSERT INTO onboarding_tasks (id, user_id, title, description, is_completed, created_at) \
                 VALUES ($1, $2, $3, $4, $5, $6)",
            )
            .bind(new_id())
            .bind(&emp_id)
            .bind(title)
            .bind(description)
            .bind(is_completed)
            .bind(now())
            .execute(&mut *tx)
            .await?;
        }
        println!("Onboarding tasks seeded");
    }

    // ---- Notifications (4) — guard: chưa có notification nào ----
    let has_notification: Option<(i32,)> = sqlx::query_as("SELECT 1 FROM notifications LIMIT 1")
        .fetch_optional(&mut *tx)
        .await?;
    if has_notification.is_none() {
        let notis = [
            (
                &emp_id,
                "Chào mừng bạn đến với công ty",
                "Chúc mừng bạn đã gia nhập đội ngũ!",
                true,
                Some("/dashboard"),
            ),
            (
                &emp_id,
                "Đơn nghỉ phép đã được duyệt",
                "Đơn nghỉ phép ngày 15/11 đã được HR phê duyệt.",
                false,
                Some("/dashboard/employee/leaves"),
            ),
            (
                &hr_id,
                "Hồ sơ mới cần duyệt",
                "Có 2 hồ sơ ứng tuyển mới cần xem xét.",
                false,
                Some("/dashboard/hr"),
            ),
            (
                &interviewer_id,
                "Lịch phỏng vấn mới",
                "Bạn có lịch phỏng vấn mới vào ngày mai.",
                false,
                Some("/dashboard/interviewer"),
            ),
        ];
        for (user_id, title, message, is_read, link) in notis {
            sqlx::query(
                "INSERT INTO notifications (id, user_id, title, message, is_read, link, created_at) \
                 VALUES ($1, $2, $3, $4, $5, $6, $7)",
            )
            .bind(new_id())
            .bind(user_id)
            .bind(title)
            .bind(message)
            .bind(is_read)
            .bind(link)
            .bind(now())
            .execute(&mut *tx)
            .await?;
        }
        println!("Notifications seeded");
    }

    // ---- Audit logs (3) — guard: chưa có log nào ----
    let has_audit: Option<(i32,)> = sqlx::query_as("SELECT 1 FROM audit_logs LIMIT 1")
        .fetch_optional(&mut *tx)
        .await?;
    if has_audit.is_none() {
        let logs = [
            (
                Some(admin_id.clone()),
                "LOGIN_SUCCESS",
                "User",
                &admin_id,
                "admin@ats.com",
                "ADMIN",
            ),
            (
                Some(hr_id.clone()),
                "LOGIN_SUCCESS",
                "User",
                &hr_id,
                "hr@example.com",
                "HR",
            ),
            (
                Some(admin_id.clone()),
                "USER_REGISTERED",
                "User",
                &hr_id,
                "hr@example.com",
                "HR",
            ),
        ];
        for (user_id, action, entity, entity_id, email, role) in logs {
            let details = sqlx::types::Json(serde_json::json!({ "email": email, "role": role }));
            sqlx::query(
                "INSERT INTO audit_logs (id, user_id, action, entity, entity_id, details, created_at) \
                 VALUES ($1, $2, $3, $4, $5, $6, $7)",
            )
            .bind(new_id())
            .bind(user_id)
            .bind(action)
            .bind(entity)
            .bind(entity_id)
            .bind(&details)
            .bind(now())
            .execute(&mut *tx)
            .await?;
        }
        println!("Audit logs seeded");
    }

    // ---- Comments (2, trên application đầu tiên theo applied_at) — guard: chưa có comment nào ----
    let has_comment: Option<(i32,)> = sqlx::query_as("SELECT 1 FROM comments LIMIT 1")
        .fetch_optional(&mut *tx)
        .await?;
    if has_comment.is_none() {
        let first_app: Option<(String,)> =
            sqlx::query_as("SELECT id FROM applications ORDER BY applied_at ASC LIMIT 1")
                .fetch_optional(&mut *tx)
                .await?;
        if let Some((first_app_id,)) = first_app {
            sqlx::query(
                "INSERT INTO comments (id, application_id, user_id, content, created_at) \
                 VALUES ($1, $2, $3, $4, $5)",
            )
            .bind(new_id())
            .bind(&first_app_id)
            .bind(&hr_id)
            .bind("Hồ sơ này có kỹ năng phù hợp với yêu cầu vị trí.")
            .bind(now())
            .execute(&mut *tx)
            .await?;
            sqlx::query(
                "INSERT INTO comments (id, application_id, user_id, content, created_at) \
                 VALUES ($1, $2, $3, $4, $5)",
            )
            .bind(new_id())
            .bind(&first_app_id)
            .bind(&interviewer_id)
            .bind("Đã phỏng vấn, ứng viên có tiềm năng tốt.")
            .bind(now())
            .execute(&mut *tx)
            .await?;
            println!("Comments seeded");
        }
    }

    tx.commit().await.context("commit transaction")?;
    println!("Seed completed successfully");
    Ok(())
}
