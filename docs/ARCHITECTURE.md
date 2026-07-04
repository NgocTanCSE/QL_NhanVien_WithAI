# ATS Premium - Architecture Documentation

## System Overview

ATS (Applicant Tracking System) Premium is an AI-powered recruitment management platform built with a monorepo architecture using Turborepo.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENTS                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │   Browser    │  │   Mobile     │  │   Admin      │         │
│  │  (React UI)  │  │   (PWA)      │  │  (Dashboard) │         │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘         │
│         │                  │                  │                  │
└─────────┼──────────────────┼──────────────────┼─────────────────┘
          │                  │                  │
          ▼                  ▼                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                      BFF LAYER (Next.js)                        │
│  ┌──────────────────────────────────────────────────────┐      │
│  │  API Routes: /auth/login, /auth/logout               │      │
│  │  Catch-All Proxy: /* → Backend                       │      │
│  │  CORS Middleware                                     │      │
│  │  HttpOnly Cookie Management                          │      │
│  └──────────────────────────────────────────────────────┘      │
│  Port: 3001                                                     │
└─────────────────────────────┬───────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    BACKEND (NestJS)                              │
│  ┌──────────────────────────────────────────────────────┐      │
│  │  Modules:                                            │      │
│  │  - Auth (JWT + Google OAuth + Brute Force)           │      │
│  │  - Users, Candidates, Jobs, Applications             │      │
│  │  - Interviews, Evaluations, Offers                   │      │
│  │  - Tests, AI, Reports, Posts                         │      │
│  │  - Employees, Leaves, Payslips                       │      │
│  │  - Notifications, Audit, Storage, Mailer             │      │
│  │  - Health, Monitoring                                │      │
│  └──────────────────────────────────────────────────────┘      │
│  Port: 4000                                                     │
│  Security: Helmet, CSRF, Rate Limiting, RBAC                    │
│  Documentation: Swagger UI at /api-docs                         │
└──────────┬──────────────────────────┬───────────────────────────┘
           │                          │
           ▼                          ▼
┌─────────────────────┐  ┌─────────────────────────────────────┐
│   PostgreSQL DB     │  │        AI SERVICE (FastAPI)          │
│  ┌───────────────┐  │  │  ┌─────────────────────────────┐   │
│  │  16 Models    │  │  │  │  Endpoints:                  │   │
│  │  10 Enums     │  │  │  │  - /parse-cv                 │   │
│  │  Prisma ORM   │  │  │  │  - /score-match              │   │
│  └───────────────┘  │  │  │  - /summarize-cv             │   │
│  Port: 5432         │  │  │  - /healthz                  │   │
└─────────────────────┘  │  └─────────────────────────────┘   │
                         │  Port: 5000                          │
                         │  AI Providers:                       │
                         │  1. Google Gemini API                │
                         │  2. HuggingFace Inference API        │
                         └─────────────────────────────────────┘
                                    │
                                    ▼
                         ┌─────────────────────┐
                         │     Redis            │
                         │  (BullMQ Queue)      │
                         │  Port: 6379          │
                         └─────────────────────┘
```

## Data Flow

### Authentication Flow

```
1. User enters email/password on Login page
2. Frontend sends POST /auth/login to BFF
3. BFF forwards to Backend POST /auth/login
4. Backend validates credentials with bcrypt
5. Backend generates JWT token
6. BFF sets HttpOnly cookie (ats_access_token)
7. BFF returns user data to Frontend
8. Frontend stores user data in localStorage
```

### Google OAuth Flow

```
1. User clicks "Login with Google"
2. Frontend redirects to Backend GET /auth/google
3. Backend redirects to Google OAuth consent screen
4. Google redirects back to Backend GET /auth/google/callback
5. Backend creates/updates Candidate record
6. Backend generates JWT token
7. Backend redirects to Frontend with token
8. Frontend sets cookie and stores user data
```

### Job Application Flow

```
1. Candidate visits /jobs/:id
2. Candidate fills application form and uploads CV
3. Frontend sends POST /applications/public/apply
4. Backend creates/updates Candidate record
5. Backend stores CV (Supabase or local storage)
6. Backend creates Application record
7. Backend optionally triggers AI analysis
8. Frontend shows success message
```

### AI Analysis Flow

```
1. HR clicks "Analyze" on Application Detail page
2. Frontend sends POST /applications/:id/analyze
3. Backend fetches CV text and Job Description
4. Backend calls AiService.scoreMatch()
5. AiService tries FastAPI microservice first
6. If microservice unavailable, tries Gemini API
7. If Gemini unavailable, falls back to HuggingFace
8. Backend saves results to Application record
9. Frontend refreshes and displays AI results
```

### Interview Scheduling Flow

```
1. HR creates interview via POST /interviews
2. Backend creates Interview record
3. Backend assigns interviewers via InterviewerAssignment
4. Backend creates Notification for interviewers
5. Interviewer sees notification in dashboard
6. Interviewer joins meeting via meeting link
7. After interview, interviewer submits Evaluation
8. HR reviews evaluation and updates Application status
```

## Security Architecture

### Authentication
- **JWT Tokens**: Short-lived access tokens (7 days)
- **HttpOnly Cookies**: Secure token storage
- **Google OAuth**: Social login support
- **Brute Force Protection**: 5 failed attempts → 15 min lockout

### Authorization (RBAC)
- **ADMIN**: Full system access
- **HR**: Recruitment management, employee management
- **INTERVIEWER**: View assigned interviews, submit evaluations
- **EMPLOYEE**: Self-service portal, leave requests, payslips

### Security Headers (Helmet)
- Content Security Policy (CSP)
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- Strict-Transport-Security (HSTS)

### Rate Limiting
- **Limit**: 100 requests per minute per IP
- **Response**: 429 Too Many Requests

### CSRF Protection
- **Required**: For POST, PUT, PATCH, DELETE requests
- **Header**: `x-csrf-token`

## Database Schema

### Core Tables
- **users**: Internal staff (Admin, HR, Interviewer, Employee)
- **candidates**: External candidates (may not have user account)
- **job_postings**: Job listings
- **applications**: Candidate applications to jobs
- **interviews**: Scheduled interviews
- **evaluations**: Interview evaluations/scorecards
- **offers**: Job offers
- **assessment_tests**: Technical assessments

### HRIS Tables
- **employee_profiles**: Employee details (department, position, salary)
- **leave_requests**: Leave applications
- **payslips**: Monthly payslips
- **onboarding_tasks**: New employee onboarding

### System Tables
- **posts**: Internal announcements/blog
- **notifications**: System notifications
- **audit_logs**: Activity audit trail
- **bulk_cv_jobs**: Bulk CV processing queue
- **quiz_questions**: Assessment test questions

## Deployment Architecture

### Development (Docker Compose)
```
docker compose up -d
```
- PostgreSQL: localhost:5432
- Redis: localhost:6379
- Backend: localhost:4000
- AI Service: localhost:5000
- BFF: localhost:3001
- Frontend: localhost:3000

### Production (Docker Compose)
```
docker compose -f docker-compose.prod.yml up -d
```
- Same services with production configs
- Health checks enabled
- Persistent volumes for data

### Cloud Deployment
- **Frontend**: Vercel (Next.js)
- **Backend**: Render/Railway (NestJS)
- **Database**: Supabase (PostgreSQL)
- **Storage**: Supabase Storage
- **AI**: Google Gemini API + HuggingFace

## Environment Variables

See `.env.example` for complete list of required environment variables.

## Performance Optimizations

1. **Database Indexes**: Composite indexes on frequently queried columns
2. **Caching**: Cache-Control headers for public endpoints
3. **CDN**: Static assets served via CDN
4. **Image Optimization**: next/image for optimized images
5. **Code Splitting**: Automatic code splitting with Next.js
6. **Lazy Loading**: Components loaded on demand

## Monitoring

- **Health Check**: GET /health
- **System Stats**: GET /monitoring/stats (CPU, Memory, Disk, DB)
- **Audit Logs**: All significant actions logged
- **Error Tracking**: Structured error responses with request IDs
