# HRMind ATS — Comprehensive Enterprise UML Architecture Documentation

This directory contains the complete, production-grade PlantUML source specifications and rendered high-resolution architecture diagrams for the **ATS Recruitment Premium Platform & HRMind AI** (Next.js 15, NestJS, FastAPI AI, Prisma ORM, Redis BullMQ).

---

## 🗺️ Master Diagram Index (21 Architectural Diagrams)

| # | Diagram Name | File | Type | Architectural Focus |
|---|--------------|------|------|---------------------|
| 1 | **C4 Container Diagram** | [`UML_container-diagram.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_container-diagram.png) | C4 Level 2 | 4-tier vertical container architecture: Presentation (Next.js 15), BFF Proxy, NestJS Core, FastAPI AI Engine, PostgreSQL & Redis BullMQ |
| 2 | **Backend Module Dependencies** | [`UML_backend-module-dependency.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_backend-module-dependency.png) | Component | NestJS modular architecture across 23 domain modules (Auth, Candidates, Jobs, Applications, AI, Leaves, Payslips, Storage) |
| 3 | **AI Microservice Components** | [`UML_ai-service-components.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_ai-service-components.png) | Component | FastAPI internal pipeline: Rate Limiter, CV Parser, Semantic JD Scorer, Fallback Chain (Gemini 2.0 Flash → HuggingFace Qwen2.5), Cache & Cost Tracker |
| 4 | **Entity Relationship Diagram (ERD)** | [`UML_entity-relationship-diagram.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_entity-relationship-diagram.png) | Class / ERD | 20 Prisma entities across 5 bounded contexts: Identity, Sourcing, Recruitment Pipeline, Assessment & Evaluations, Employee Self-Service |
| 5 | **Deployment Topology** | [`UML_deployment-diagram.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_deployment-diagram.png) | Deployment | Docker Compose multi-container networking: Nginx proxy, Next.js Standalone, NestJS, FastAPI, Postgres & Redis persistent volumes |
| 6 | **Overall System Use Case** | [`UML_usecase-overall.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_usecase-overall.png) | Use Case | 5 human actors (Admin, HR, Interviewer, Candidate, Employee) + AI Subsystem interacting with 5 core functional domains |
| 7 | **Frontend Client Architecture** | [`UML_frontend-architecture.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_frontend-architecture.png) | Component | Next.js 15 App Router, React 19, Shadcn UI, TanStack Query v5 optimistic mutations, Privacy Mode Salary Masking Context |
| 8 | **Sequence: CV Parsing & AI Matching** | [`UML_seq-cv-parsing-matching.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_seq-cv-parsing-matching.png) | Sequence | Async application submission, Redis BullMQ queue dispatch, FastAPI CV extraction, Gemini/HF fallback scoring, real-time Kanban sync |
| 9 | **Sequence: Google OAuth & BFF Auth** | [`UML_seq-auth-google.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_seq-auth-google.png) | Sequence | Google Identity consent flow, backend profile synchronization, JWT token generation, BFF HttpOnly SameSite cookie storage |
| 10 | **Sequence: Interview & Scorecard** | [`UML_seq-interview-evaluation.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_seq-interview-evaluation.png) | Sequence | Interview scheduling, multi-rubric evaluation scorecard submission, consensus hiring decision, automated offer generation |
| 11 | **Sequence: Leave Approval & Payroll** | [`UML_seq-leave-approval.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_seq-leave-approval.png) | Sequence | Employee leave request workflow, balance validation, manager approval, automated end-of-month payslip deduction calculation |
| 12 | **State Machine: Application Pipeline** | [`UML_state-application-pipeline.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_state-application-pipeline.png) | State Machine | `APPLIED` → `SCREENING` → `TEST` → `INTERVIEW` → `OFFER` → `HIRED` / `REJECTED` |
| 13 | **State Machine: Leave Request** | [`UML_state-leave-request.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_state-leave-request.png) | State Machine | `PENDING` → `APPROVED` / `REJECTED` / `CANCELLED` |
| 14 | **Activity: Bulk CV Ingestion Flow** | [`UML_pipeline-bulk-cv-processing.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_pipeline-bulk-cv-processing.png) | Activity / Flow | ZIP archive upload → decompression → parallel BullMQ worker pool → AI parsing & JD scoring → batch DB update |
| 15 | **Sequence: Online Quiz Assessment** | [`UML_seq-online-assessment.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_seq-online-assessment.png) | Sequence | Candidate online test execution, anti-cheat detection, hybrid MCQ + AI grading, automated Kanban progression |
| 16 | **Sequence: Candidate to Employee Onboarding** | [`UML_seq-candidate-to-employee-onboarding.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_seq-candidate-to-employee-onboarding.png) | Sequence | Candidate accepts offer, automated EmployeeProfile & employeeCode generation, welcome email, and onboarding task checklist assignment |
| 17 | **Sequence: Monthly Payroll & Payslips** | [`UML_seq-monthly-payroll-payslip.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_seq-monthly-payroll-payslip.png) | Sequence | Monthly payroll computation, working days calculation, unpaid leave deduction, PIT/insurance calculation, and batch payslip publication |
| 18 | **State Machine: Employee Lifecycle** | [`UML_state-employee-lifecycle.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_state-employee-lifecycle.png) | State Machine | Comprehensive organization lifecycle: `HIRED` → `PROBATION` → `ACTIVE` → `ON_LEAVE` → `PROMOTED` → `OFFBOARDING` → `TERMINATED` |
| 19 | **State Machine: Payslip Reconciliation** | [`UML_state-payslip-lifecycle.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_state-payslip-lifecycle.png) | State Machine | `DRAFT` → `PENDING_HR_REVIEW` → `APPROVED` → `PUBLISHED` → `VIEWED` / `DISPUTED` |
| 20 | **Component: Privacy Mode & RBAC Masking** | [`UML_component-privacy-mode-rbac.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_component-privacy-mode-rbac.png) | Component | PrivacyModeContext, salary masking formatter (`****** VND`), RolesGuard endpoint authorization & audit log enforcement |
| 21 | **Sequence: Internal Communication Feed** | [`UML_seq-internal-communication-feed.png`](file:///home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml/UML_seq-internal-communication-feed.png) | Sequence | Company announcement publishing, batch employee notification dispatch, thread comments and social engagement |

---

## 🛠️ Prerequisites & Rendering Instructions

### Dependencies
- **Java Runtime Environment**: OpenJDK 17+ (installed at `/usr/bin/java`)
- **PlantUML**: Version 2.18+ (`plantuml.jar`)
- **Layout Engine**: Smetana (pure Java Graphviz-compatible layout engine, no external C binaries needed)

### Command Line Rendering
To regenerate all diagrams from `UML_Diagrams.puml`:

```bash
cd /home/ngoctan/Downloads/QL_NhanVien_Hackathon/docs/uml

# Render all diagrams to PNG
java -Djava.awt.headless=true -DPLANTUML_LIMIT_SIZE=16384 -jar /home/ngoctan/.antigravity-ide/extensions/jebbs.plantuml-2.18.1/plantuml.jar -P"layout=smetana" UML_Diagrams.puml
```

---

## 🏛️ Architectural Context & Domain Design

### 1. Database Bounded Contexts (PostgreSQL + Prisma ORM)
1. **Identity & Access Control**: `User`, `Role` (`ADMIN`, `HR`, `INTERVIEWER`, `EMPLOYEE`), `AuditLog`.
2. **Talent Pool & Sourcing**: `Candidate`, `CandidateSource` (`DIRECT`, `LINKEDIN`, `REFERRAL`, `TOPCV`), blacklisting logic.
3. **Recruitment Pipeline**: `JobPosting`, `Application`, `BulkCvJob`, Kanban stage transitions.
4. **Assessment & Evaluations**: `Interview`, `InterviewerAssignment`, `Evaluation` (Scorecard rubrics), `Offer`, `AssessmentTest`, `QuizQuestion`.
5. **Employee Self-Service (ESS)**: `EmployeeProfile`, `LeaveRequest`, `Payslip`, `OnboardingTask`, `Notification`, `NotificationPreference`.

### 2. HRMind AI Dual Provider Fallback Engine
- **Primary Provider**: Google Gemini 2.0 Flash Lite for ultra-fast latency (<1.5s) and JSON structured extraction.
- **Secondary Fallback**: HuggingFace Inference API (`Qwen/Qwen2.5-7B-Instruct`) automatically invoked if Gemini encounters rate-limits (HTTP 429), quota exhaustion, or timeouts.
- **Cost & Token Monitoring**: In-memory cost tracking per IP/user and LRU response caching to prevent duplicate LLM calls on identical CV-JD pairs.
