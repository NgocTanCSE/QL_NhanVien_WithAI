# 1. Tổng Quan Dự Án

|HRMind – Nền tảng Quản lý & Tuyển dụng Nhân viên tích hợp AI| | |
|---|---|---|
|Tài liệu tổng quan hệ thống – Phiên bản 1.0 "| Phân loại: Nội bộ| | |
|Hạng mục|Nội dung chi tiết|Ghi chú|
|📋 Tên dự án|HRMind – Nền tảng Quản lý & Tuyển dụng Nhân viên tích hợp AI|Human Resource + AI Mindset|
|🎯 Tầm nhìn|Xây dựng hệ sinh thái quản trị nhân sự toàn diện: tuyển dụng thông minh, quản lý hiệu suất tự động, phát triển nhân tài bền vững với sức mạnh của AI – hướng tới trở thành nền tảng HRM #1 Đông Nam Á|Hướng tới scale toàn khu vực|
|🚀 Sứ mệnh|Số hóa toàn bộ quy trình nhân sự: từ đăng tuyển, sàng lọc CV bằng AI, phỏng vấn tự động, onboarding, theo dõi KPI thời gian thực, đến phân tích dự báo nghỉ việc – giúp doanh nghiệp ra quyết định nhân sự chính xác & nhanh hơn|Gắn với chuyển đổi số doanh nghiệp|
|🏆 Mục tiêu|1) Rút ngắn thời gian tuyển dụng 70%  2) Lọc CV tự động với độ chính xác ≥92%  3) Tăng tỷ lệ giữ chân nhân viên 40%  4) Kết nối 10,000+ doanh nghiệp  5) Quản lý 500,000+ hồ sơ nhân viên  6) Dự báo nghỉ việc với độ chính xác ≥85%|Mục tiêu 3 năm|
|💎 Giá trị cốt lõi|1) AI-First: AI ở mọi điểm chạm quy trình nhân sự  2) Data-Driven: mọi quyết định dựa trên dữ liệu  3) Fairness: tuyển dụng công bằng, loại bỏ định kiến  4) Privacy: bảo mật dữ liệu cá nhân tuyệt đối  5) Agility: thích nghi nhanh với thay đổi thị trường lao động| |
|👥 Đối tượng người dùng|Ứng viên, Nhà tuyển dụng (HR), Quản lý bộ phận, Giám đốc nhân sự (CHRO), CEO/Lãnh đạo, Admin hệ thống, Đối tác headhunt, Nhân viên nội bộ, Đào tạo & phát triển (L&D)|10 loại vai trò|
|⭐ Điểm nổi bật|1) AI CV Screening tốc độ cao  2) AI Interview Copilot (gợi ý câu hỏi theo JD)  3) Predictive Analytics: dự báo nghỉ việc  4) Performance Heatmap thời gian thực  5) AI Career Path Recommendation  6) Smart Onboarding tự động  7) Sentiment Analysis nội bộ  8) Salary Benchmarking AI|Unique selling points|
|🔄 Mô hình hoạt động|SaaS B2B (gói theo số nhân viên) + Marketplace tuyển dụng + AI Add-on premium + API cho tích hợp HRIS  + Dịch vụ tư vấn nhân sự|Hybrid revenue model|
|🏗️ Kiến trúc tổng quan|Frontend: NextJS + React Native  Backend: NestJS + FastAPI (AI)  DB: PostgreSQL + MongoDB + Redis + Elasticsearch  AI: Python + LLM + ML models  Cloud: AWS/GCP  Auth: OAuth2 + JWT  Queue: BullMQ/Kafka|Microservice Architecture|

## Kiến trúc hệ thống (Mermaid)
```mermaid
graph LR
  subgraph Frontend
    FE[Next.js / React Native]
  end
  subgraph BFF
    API[API (Next.js API proxy)]
  end
  subgraph Backend
    BE[NestJS]
    AI[FastAPI AI Service]
    DB[(PostgreSQL)]
    Mongo[(MongoDB)]
    Redis[(Redis)]
    ES[(Elasticsearch)]
    Queue[BullMQ]
  end
  FE -->|calls| API
  API -->|forwards| BE
  BE -->|reads/writes| DB
  BE -->|reads/writes| Mongo
  BE -->|caches| Redis
  BE -->|searches| ES
  BE -->|queues| Queue
  Queue -->|processes| AI
```
|🧭 Định hướng mở rộng|Phase 1: Doanh nghiệp Việt Nam → Phase 2: SME & Enterprise → Phase 3: Toàn quốc → Phase 4: Đông Nam Á (TH, MY, ID)|Chiến lược mở rộng theo phân khúc|
|📅 Roadmap|MVP (3 tháng) → Phase 1: Core HRM (6 tháng) → Phase 2: AI Advanced (12 tháng) → Phase 3: Enterprise & Scale (18 tháng) → ASEAN (24 tháng)|Timeline tổng quan|
|💰 Mô hình doanh thu|1) SaaS theo đầu nhân viên ($3-15/user/tháng)  2) Gói Enterprise (custom)  3) AI Premium Add-on  4) Job Board & tuyển dụng  5) API Integration fee  6) Dịch vụ tư vấn|Đa nguồn thu|
|📊 KPI chính|Doanh nghiệp: 10,000+ (Y2) "| Nhân viên quản lý: 500K+ "| Time-to-hire giảm: 70% "| CV screening accuracy: ≥92% "| Attrition prediction accuracy: ≥85% "| NPS: >60 "| MRR: $500K (Y2)|Đo lường hàng quý|
|🔗 Công nghệ AI trọng tâm|LLM (GPT-4o/Gemini): phân tích JD & CV  BERT Vietnamese: phân loại & sentiment  ML: dự báo nghỉ việc, đánh giá hiệu suất  NLP: phân tích phản hồi nhân viên  Computer Vision: xác minh danh tính video interview|AI Stack|
|🛡️ Tuân thủ & Pháp lý|PDPA (Việt Nam), GDPR (EU chuẩn), Bộ luật Lao động Việt Nam, ISO 27001 (bảo mật dữ liệu), SOC 2 Type II (cloud security), Equal Employment Opportunity – chống phân biệt đối xử|Compliance Framework|

## Monitoring & Alerting
- **Prometheus**: metrics exposed at `GET /metrics` (backend) – includes process, HTTP request latency, error rate, DB connections, BullMQ queue depth, AI microservice latency.
- **Grafana**: ready‑to‑import dashboard `dashboard.json` (to be added later) visualising the above metrics.
- **Alerting**: Slack webhook integration for critical alerts (error‑rate > 5 %, latency > 500 ms, queue backlog > 100).  Configuration via env `ALERT_SLACK_WEBHOOK`.
- **Health checks**: `/health/z` (liveness) and `/health` (readiness) already in place; CI now curls them.
- **Future**: add custom business‑level metrics (active users, AI match latency, job‑posting rate).

## API – Bulk CV Processing

- **Endpoint:** `POST /ai/bulk-cv`
- **Request body:** `BulkCvDto` (array of jobs, each with `cvText` and `jobDescription`).
- **Authentication:** JWT guard (same as other AI endpoints).
- **Response:** `{ queuedJobIds: string[] }` – list of BullMQ job IDs.
- **Additional GET endpoint** `GET /ai/bulk-cv/:id` returns stored job status and result.
- **CSV Export:** Giao diện HR Dashboard cho phép xuất danh sách hồ sơ mới nhất dưới dạng CSV (`/api/applications?status=NEW` → `recent_applications.csv`).
- **Validation:** Uses `class-validator` (`@IsArray`, `@ValidateNested`, `@IsString`). Invalid payload returns 400 Bad Request.
- **Processing flow:**
  1. Controller enqueues each job via `BulkCvQueue.addJob`.
  2. `BulkCvWorker` consumes jobs, calls `AiService.parseCv` and `AiService.scoreMatch`, logs results (future: persist to DB).
  3. Metrics: queue depth exposed via Prometheus (`bullmq_queue_length`), processing latency recorded by default BullMQ metrics.

**Future enhancements**
- Persist job results to PostgreSQL (or Redis cache) and provide a `GET /ai/bulk-cv/:jobId` status endpoint.
- Add retry/back‑off strategy for failed jobs.
- Expose per‑job metrics (duration, success/failure) to Prometheus.
