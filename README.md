# ATS Recruitment Premium - AI-Powered Platform

He thong Quan tri Tuyen dung (ATS) the he moi tich hop Trí tuen nhan tao (Gemini AI + HuggingFace), giup tu dong hoa quy trinh sang loc ho so, cham diem ung vien va toi uu hoa hieu suat lam viec cho phong Nhan su.

## Tinh nang noi bat

- **Tro ly Gemini AI**: Tu dong phan tich CV, trich xuat thong tin va cham diem Matching Score (0-100%) dua tren JD.
- **Pipeline tuyen dung**: 5 stage lop (Moi, Sang loc, Dang duyet, Phong van, Moi lam viec) + 2 trang thai ket thuc (Da tuyen, Tu choi), chuyen stage bang tab tren bang Pipeline.
- **HR Analytics**: He thong bao cao Pheuyen tuyen dung (Funnel) va thong ke nguon ung vien theo thoi gian thuc.
- **Online Assessment**: He thong bai kiem tra nang luc dau vao va phieu danh gia (Scorecard) chuyen nghiep — truy cap tai `/portal/test`.
- **Career Site**: Cong nghe nghiep hien dai, ho tro ung tuy nhanh (Guest Apply) va tra cuu trang thai ho so.
- **Bao mat & Phan quyen**: Phan quyen RBAC theo vai tro nguoi dung (Admin/HR/Interviewer/Employee/Candidate).

## Cong nghe su dung

- **Frontend**: Next.js 15 (App Router), Tailwind CSS, Shadcn UI, Lucide Icons, React Query, Recharts
- **Backend**: NestJS, Prisma ORM, Passport.js (JWT + Google OAuth)
- **AI Engine**: Google Gemini Pro API + HuggingFace Inference API (fallback chain)
- **AI Microservice**: FastAPI (Python) - xu ly AI doc lap
- **Database**: PostgreSQL (Supabase) voi Prisma migrations
- **BFF Layer**: Next.js API proxy voi cookie-based auth
- **Infrastructure**: Turborepo, Docker Compose (dev + prod), Redis (BullMQ job queue)
- **Security**: Helmet, CSRF protection, Rate limiting (100 req/min), Brute force protection
- **Testing**: Jest unit tests cho Auth, Applications, AI modules
- **CI/CD**: GitHub Actions voi lint, typecheck, test, build, Docker verify

## Cau truc Monorepo

```
├── apps
│   ├── frontend       # Giao dien Next.js (React 19)
│   ├── api            # BFF Layer (Next.js API proxy)
│   ├── backend        # API NestJS (Dockerized)
│   └── ai-service     # AI Microservice (FastAPI/Python)
├── packages
│   ├── db             # Schema Prisma & Database Client
│   ├── ui             # Shared UI Components
│   └── shared-types   # Typescript interfaces dung chung
├── .github/workflows  # GitHub Actions CI/CD
├── docker-compose.yml         # Dev environment
├── docker-compose.prod.yml    # Production environment
└── turbo.json                 # Cau hinh Monorepo Pipeline
```

## Huong dan cai dat & Chay Local

### 1. Cau hinh Environment Variables
Tao file `.env` tai cac thu muc `apps/backend/` va `apps/frontend/` dua tren file `.env.example`.

### 2. Cai dat Dependencies
```bash
npm install
```

### 3. Chay du an
```bash
npx turbo run dev
```

### 4. Database
```bash
# Generate Prisma client
npm run db:generate --workspace=@repo/db

# Push schema to database
npm run db:push --workspace=@repo/db

# Seed data
npm run seed
```

### 5. Docker
```bash
# Development
docker compose up -d

# Production
docker compose -f docker-compose.prod.yml up -d
```

## API Documentation

- Swagger UI: `http://localhost:7860/api-docs` (khi backend chay)
- Endpoint duoc bao ve bang JWT; dung `Authorization: Bearer <token>`
- Rate limiting: toi da 100 request/phut/IP
- CSRF protection: yeu cau header `x-csrf-token` cho cac request POST/PUT/PATCH/DELETE
- AI microservice (FastAPI): `http://localhost:5000`
- BFF Layer: `http://localhost:3001`

## Account Mac Dinh (Sau Seed)

| Email | Password | Role |
|-------|----------|------|
| admin@ats.com | password123 | ADMIN |
| hr@example.com | password123 | HR |
| employee@example.com | password123 | EMPLOYEE |
| interviewer@example.com | password123 | INTERVIEWER |

## API Endpoints Quan Trong

### Auth
- `POST /auth/login` - Dang nhap
- `GET /auth/google` - Google OAuth
- `POST /auth/register` - Dang ky (admin demo)

### Jobs
- `GET /jobs/public` - Danh sach viec lam cong khai
- `GET /jobs` - Danh sach viec lam (HR/Admin)
- `POST /jobs` - Tao tin tuyen dung

### Applications
- `POST /applications/public/apply` - Ung tuy cong khai
- `GET /applications` - Danh sach don ung tuyen
- `PUT /applications/:id/status` - Cap nhat trang thai

### AI
- `POST /ai/parse-cv` - Phan tich CV
- `POST /ai/score-match` - Cham diem phu hop
- `POST /ai/summarize-cv` - Tom tat CV

### Reports
- `GET /reports/dashboard` - Thong ke dashboard
- `GET /reports/funnel` - Pheuyen tuyen dung
- `GET /reports/sources` - Thong ke nguon ung vien

## Lien he

Du an duoc phat trien cho cuoc thi Hackathon.
Dev: Ngoc Tan
