# ATS Premium - API Documentation

## Overview

ATS Premium Backend API built with NestJS. All endpoints are documented via Swagger UI at `/api-docs` when the backend server is running.

## Authentication

- **JWT Token**: Required for protected endpoints
- **Format**: `Authorization: Bearer <token>`
- **Cookie**: `ats_access_token` (HttpOnly, managed by BFF layer)

## Base URLs

| Environment | Backend | BFF | AI Service |
|---|---|---|---|
| Development | http://localhost:4000 | http://localhost:3001 | http://localhost:5000 |
| Production | Configured via BACKEND_URL | Configured via FRONTEND_URL | http://ai-service:5000 |

---

## Auth Endpoints

### POST /auth/login
- **Description**: User login with email/password
- **Body**: `{ email: string, password: string }`
- **Response**: `{ accessToken: string, user: { id, email, role } }`

### GET /auth/google
- **Description**: Redirect to Google OAuth

### GET /auth/google/callback
- **Description**: Google OAuth callback handling

### GET /auth/verify-email
- **Description**: Verify candidate email via token
- **Query**: `token: string`

### POST /auth/register
- **Description**: Register a new user (admin only)
- **Body**: `{ email: string, role: string }`
- **Auth**: Admin

### GET /auth/users
- **Description**: List all users (admin)
- **Auth**: Admin

### GET /auth/candidates
- **Description**: List all candidates (admin)
- **Auth**: Admin

### POST /auth/users/:id/role
- **Description**: Update user role (admin)
- **Body**: `{ role: string }`
- **Auth**: Admin

### DELETE /auth/users/:id
- **Description**: Delete a user (admin)
- **Auth**: Admin

---

## Jobs Endpoints

### GET /jobs/public
- **Description**: List open jobs (public)
- **Response**: Array of job postings

### GET /jobs/public/:id
- **Description**: Get job detail by ID (public)

### GET /jobs
- **Description**: Get all jobs with optional status filter
- **Query**: `status?: string, page?: number, limit?: number`
- **Auth**: HR/Admin

### GET /jobs/:id
- **Description**: Get job detail by ID
- **Auth**: Any authenticated user

### POST /jobs
- **Description**: Create a new job
- **Body**: `{ title, description, salaryMin, salaryMax, department, headcount, status, deadline, isFeatured }`
- **Auth**: HR/Admin

### PUT /jobs/:id
- **Description**: Update a job by ID
- **Auth**: HR/Admin

### POST /jobs/:id/clone
- **Description**: Clone a job
- **Auth**: HR/Admin

### DELETE /jobs/:id
- **Description**: Delete a job
- **Auth**: HR/Admin

---

## Candidates Endpoints

### POST /candidates
- **Description**: Create a new candidate
- **Body**: `{ fullName, email, phone, source }`
- **Auth**: HR/Admin

### GET /candidates
- **Description**: List all candidates
- **Query**: `blacklisted?: string`
- **Auth**: HR/Admin

### GET /candidates/check-status
- **Description**: Check verification status (public)
- **Query**: `email: string`

### GET /candidates/applications-by-email
- **Description**: Get applications by candidate email (public)
- **Query**: `email: string`

### GET /candidates/export/csv
- **Description**: Export candidates as CSV
- **Auth**: HR/Admin

### PUT /candidates/:id/blacklist
- **Description**: Blacklist a candidate
- **Body**: `{ reason: string }`
- **Auth**: HR/Admin

### PUT /candidates/:id/unblacklist
- **Description**: Remove candidate from blacklist
- **Auth**: HR/Admin

### GET /candidates/:id/view-cv
- **Description**: View candidate CV in browser
- **Auth**: Any authenticated user

### GET /candidates/:id/download-cv
- **Description**: Download candidate CV as PDF
- **Auth**: Any authenticated user

---

## Applications Endpoints

### POST /applications/public/apply
- **Description**: Apply for a job via public Career Site
- **Body**: FormData with CV file + `{ fullName, email, phone, jobId, source }`

### POST /applications/apply-with-profile
- **Description**: Apply using stored candidate profile
- **Body**: `{ jobId: string }`
- **Auth**: Any authenticated user

### GET /applications/my
- **Description**: Get my own applications
- **Auth**: Any authenticated user

### GET /applications
- **Description**: Get all applications with filters
- **Query**: `jobId?: string, status?: string, page?: number, limit?: number`
- **Auth**: HR/Admin

### GET /applications/:id
- **Description**: Get application detail
- **Auth**: HR/Admin/Interviewer

### PUT /applications/:id
- **Description**: Update an application
- **Body**: `{ status?, notes?, isTalentPool? }`
- **Auth**: HR/Admin

### PUT /applications/:id/status
- **Description**: Change application status
- **Body**: `{ status: string }`
- **Auth**: HR/Admin

### PUT /applications/:id/talent-pool
- **Description**: Toggle talent-pool flag
- **Body**: `{ isTalentPool: boolean }`
- **Auth**: HR/Admin

### POST /applications/:id/analyze
- **Description**: Trigger AI analysis for an application
- **Auth**: HR/Admin

### PUT /applications/:id/offer-status
- **Description**: Update offer status
- **Body**: `{ status: string }`
- **Auth**: HR/Admin

---

## Interviews Endpoints

### GET /interviews
- **Description**: List all interviews
- **Auth**: Any authenticated user

### POST /interviews
- **Description**: Create a new interview
- **Body**: `{ applicationId, title, scheduledAt, format, meetingLink }`
- **Auth**: HR/Admin

### PUT /interviews/:id
- **Description**: Update an interview
- **Auth**: HR/Admin

### DELETE /interviews/:id
- **Description**: Delete an interview
- **Auth**: HR/Admin

---

## Evaluations Endpoints

### GET /evaluations
- **Description**: List all evaluations
- **Auth**: Any authenticated user

### POST /evaluations
- **Description**: Create a new evaluation
- **Body**: `{ applicationId, interviewerId, skillsScore, attitudeScore, englishScore, note, isPassed }`
- **Auth**: Interviewer/Admin

### PUT /evaluations/:id
- **Description**: Update an evaluation
- **Auth**: Interviewer/Admin

---

## Offers Endpoints

### GET /offers
- **Description**: List all offers
- **Auth**: HR/Admin

### POST /offers
- **Description**: Create a new offer
- **Body**: `{ applicationId, salaryOffered, benefits }`
- **Auth**: HR/Admin

### PUT /offers/:id/status
- **Description**: Update offer status
- **Body**: `{ status: string }`
- **Auth**: HR/Admin

---

## Tests Endpoints

### GET /tests/quiz/categories
- **Description**: Get quiz categories available

### GET /tests/quiz/:category
- **Description**: Get quiz questions by category

### POST /tests
- **Description**: Create a new test entry
- **Body**: `{ applicationId, testUrl }`
- **Auth**: HR/Admin

### GET /tests/application/:applicationId
- **Description**: Get tests for an application
- **Auth**: Any authenticated user

### PUT /tests/:id/submit
- **Description**: Submit test result
- **Body**: `{ score: number }`
- **Auth**: Any authenticated user

---

## AI Endpoints

### POST /ai/parse-cv
- **Description**: Parse CV text into structured JSON
- **Body**: `{ cvText: string }`
- **Auth**: Any authenticated user

### POST /ai/score-match
- **Description**: Score CV vs job description matching
- **Body**: `{ jobDescription: string, cvText: string }`
- **Auth**: Any authenticated user

### POST /ai/summarize-cv
- **Description**: Summarize CV for HR
- **Body**: `{ cvUrl?, candidateName?, jobTitle?, rawText? }`
- **Auth**: Any authenticated user

### POST /ai/bulk-cv
- **Description**: Enqueue bulk CV processing
- **Body**: `{ jobs: [{ cvText, jobDescription }] }`
- **Auth**: Any authenticated user

### GET /ai/bulk-cv/:id
- **Description**: Get bulk CV job status
- **Auth**: Any authenticated user

---

## Reports Endpoints

### GET /reports/dashboard
- **Description**: Get dashboard statistics
- **Auth**: HR/Admin

### GET /reports/funnel
- **Description**: Get recruitment funnel data
- **Query**: `jobId?: string`
- **Auth**: HR/Admin

### GET /reports/sources
- **Description**: Get source statistics
- **Auth**: HR/Admin

### GET /reports/system-stats
- **Description**: Get system statistics
- **Auth**: Admin

---

## Posts Endpoints

### GET /posts
- **Description**: List all posts
- **Auth**: Any authenticated user

### POST /posts
- **Description**: Create a new post
- **Body**: `{ title, content, category, status, excerpt? }`
- **Auth**: Admin

### PUT /posts/:id
- **Description**: Update a post
- **Auth**: Admin

### DELETE /posts/:id
- **Description**: Delete a post
- **Auth**: Admin

---

## Employees Endpoints

### GET /employees/profile
- **Description**: Get current employee profile
- **Auth**: Any authenticated user

### PUT /employees/profile
- **Description**: Update current employee profile
- **Body**: `{ fullName?, department?, position?, baseSalary?, bankAccount?, taxCode?, address?, notes? }`
- **Auth**: Any authenticated user

### GET /employees/onboarding
- **Description**: Get onboarding tasks
- **Auth**: Any authenticated user

### PUT /employees/onboarding/:id
- **Description**: Toggle onboarding task completion
- **Body**: `{ isCompleted: boolean }`
- **Auth**: Any authenticated user

### GET /employees/admin/all
- **Description**: List all employees
- **Auth**: HR/Admin

### PUT /employees/admin/:id
- **Description**: Admin update employee profile
- **Body**: `{ fullName?, department?, position?, baseSalary?, ... }`
- **Auth**: HR/Admin

---

## Leaves Endpoints

### GET /leaves/my-leaves
- **Description**: Get current user's leave requests
- **Auth**: Any authenticated user

### GET /leaves/balance
- **Description**: Get current user's leave balance
- **Auth**: Any authenticated user

### POST /leaves
- **Description**: Create a new leave request
- **Body**: `{ startDate, endDate, reason, type }`
- **Auth**: Any authenticated user

### GET /leaves/all
- **Description**: List all leave requests
- **Query**: `status?: string`
- **Auth**: HR/Admin

### PUT /leaves/:id/status
- **Description**: Update leave request status
- **Body**: `{ status: string }`
- **Auth**: HR/Admin

---

## Payslips Endpoints

### GET /payslips/my-payslips
- **Description**: Get current user's payslips
- **Auth**: Any authenticated user

### POST /payslips/:id/view
- **Description**: Mark a payslip as viewed
- **Auth**: Any authenticated user

### GET /payslips/all
- **Description**: List all payslips
- **Query**: `month?: string, year?: string`
- **Auth**: HR/Admin

### GET /payslips/:id/export
- **Description**: Export a payslip as PDF
- **Auth**: HR/Admin

### POST /payslips
- **Description**: Create a new payslip entry
- **Body**: `{ userId, month, year, baseSalary, bonus, deductions }`
- **Auth**: HR/Admin

### POST /payslips/generate-monthly
- **Description**: Generate monthly payslips
- **Body**: `{ month: number, year: number }`
- **Auth**: HR/Admin

---

## Users Endpoints

### GET /users
- **Description**: List users with pagination
- **Query**: `page?: number, limit?: number`
- **Auth**: Any authenticated user

### POST /users
- **Description**: Create a new user
- **Body**: `{ email, password, role, fullName? }`
- **Auth**: Any authenticated user

### PUT /users/:id
- **Description**: Update a user by ID
- **Body**: `{ role?, isActive?, fullName?, password? }`
- **Auth**: Any authenticated user

### DELETE /users/:id
- **Description**: Delete a user by ID
- **Auth**: Any authenticated user

---

## Notifications Endpoints

### GET /notifications
- **Description**: List notifications for current user
- **Auth**: Any authenticated user

### GET /notifications/unread-count
- **Description**: Get unread notification count
- **Auth**: Any authenticated user

### PUT /notifications/mark-all-read
- **Description**: Mark all notifications as read
- **Auth**: Any authenticated user

### PUT /notifications/:id/read
- **Description**: Mark a notification as read
- **Auth**: Any authenticated user

### DELETE /notifications/:id
- **Description**: Delete a notification
- **Auth**: Any authenticated user

---

## Audit Endpoints

### GET /audit
- **Description**: List audit logs
- **Auth**: Admin

---

## Health Endpoints

### GET /health
- **Description**: Health check
- **Response**: `{ status: 'ok' }`

### GET /monitoring/stats
- **Description**: System monitoring stats
- **Auth**: Admin

---

## Error Codes

| Code | Description |
|---|---|
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Invalid or missing token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource does not exist |
| 409 | Conflict - Resource already exists |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error |

## Rate Limiting

- **Limit**: 100 requests per minute per IP
- **Headers**: X-RateLimit-Limit, X-RateLimit-Remaining

## CSRF Protection

- **Required**: For POST, PUT, PATCH, DELETE requests
- **Header**: `x-csrf-token`

## Swagger UI

Access the interactive API documentation at:
- Development: http://localhost:4000/api-docs
- Production: Configured via BACKEND_URL
