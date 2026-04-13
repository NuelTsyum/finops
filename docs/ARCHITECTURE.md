# FinOps OS — Complete System Architecture

## 1. High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
│   Next.js 14 (App Router) │ React Query │ Recharts │ TailwindCSS            │
│   Pages: Dashboard │ Invoices │ Budgets │ Approvals │ Vendors │ Scenarios   │
└────────────────────────────────────┬─────────────────────────────────────────┘
                                     │ HTTPS / REST
┌────────────────────────────────────▼─────────────────────────────────────────┐
│                           API GATEWAY (Nginx)                                │
│              Rate Limiting │ SSL Termination │ Load Balancing                │
└──────┬──────────────────────┬──────────────────────┬────────────────────────┘
       │                      │                      │
┌──────▼──────┐   ┌───────────▼──────────┐  ┌───────▼────────────────────────┐
│  Auth       │   │   Core API           │  │   AI Processing Layer          │
│  Service    │   │   (FastAPI)          │  │   (FastAPI)                    │
│  JWT/OAuth  │   │   Port 8000          │  │   OCR │ NLP │ ML │ LLM         │
└──────┬──────┘   └───────────┬──────────┘  └───────┬────────────────────────┘
       │                      │                      │
       └──────────────────────▼──────────────────────┘
                              │
┌─────────────────────────────▼────────────────────────────────────────────────┐
│                           DATA LAYER                                         │
│   PostgreSQL 16 (primary) │ Redis 7 (cache) │ MinIO (files/invoices)        │
└──────────────────────────────────────────────────────────────────────────────┘
```

## 2. Module Map

```
finops-os/
├── backend/
│   ├── app/
│   │   ├── main.py                    # FastAPI app, routers, CORS, lifespan
│   │   ├── core/
│   │   │   ├── config.py              # Pydantic settings (env vars)
│   │   │   ├── database.py            # Async SQLAlchemy engine + session
│   │   │   ├── security.py            # JWT, bcrypt, RBAC dependencies
│   │   │   └── storage.py             # MinIO/S3 client
│   │   ├── models/
│   │   │   └── __init__.py            # All ORM models (Company, User, Invoice…)
│   │   ├── api/routes/
│   │   │   ├── auth.py                # Register, login, refresh, logout
│   │   │   ├── invoices.py            # Upload, list, get, patch
│   │   │   ├── transactions.py        # CRUD, bulk, category summary
│   │   │   ├── dashboard.py           # KPIs, overview (single endpoint)
│   │   │   ├── analyst.py             # AI chat, forecast, simulate, scenarios
│   │   │   ├── budgets.py             # CRUD, alerts, AI suggest
│   │   │   ├── vendors.py             # CRUD, scorecard, pricing trend
│   │   │   ├── approvals.py           # Queue, approve/reject, rules
│   │   │   └── tax.py                 # Summary, records, calculate
│   │   ├── services/
│   │   │   ├── invoice_service.py     # Full OCR→extract→anomaly→persist pipeline
│   │   │   ├── dashboard_service.py   # KPI aggregation queries
│   │   │   └── vendor_service.py      # Scorecard, pricing trend, alternatives
│   │   └── ai/
│   │       ├── ocr.py                 # PaddleOCR + Tesseract fallback
│   │       ├── extractor.py           # Regex NLP + LLM fallback extraction
│   │       ├── classifier.py          # TF-IDF + LogisticRegression categorizer
│   │       ├── forecaster.py          # Prophet + ARIMA cashflow forecasting
│   │       ├── anomaly.py             # Rule checks + Isolation Forest
│   │       ├── analyst.py             # NL→SQL→LLM narrative (RAG pattern)
│   │       ├── tax.py                 # PPN, PPh21, PPh23 calculators
│   │       └── simulator.py           # Scenario financial modeling
│   ├── migrations/
│   │   └── 001_initial_schema.sql
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── layout.tsx             # Root layout + Providers
│       │   ├── providers.tsx          # React Query provider
│       │   ├── globals.css            # Tailwind base
│       │   ├── login/page.tsx         # Auth page (login + register)
│       │   ├── dashboard/page.tsx     # Main dashboard
│       │   ├── invoices/page.tsx      # Invoice management + upload
│       │   ├── budgets/page.tsx       # Budget planning + alerts
│       │   ├── approvals/page.tsx     # Approval queue
│       │   ├── vendors/page.tsx       # Vendor scorecard
│       │   └── scenarios/page.tsx     # Scenario simulation
│       ├── components/
│       │   ├── dashboard/
│       │   │   ├── KPIGrid.tsx        # 6-metric KPI cards
│       │   │   ├── AnalystChat.tsx    # AI chat interface
│       │   │   └── ScenarioSimulator.tsx
│       │   ├── charts/
│       │   │   ├── CashflowChart.tsx  # Area chart + forecast overlay
│       │   │   └── ExpenseCharts.tsx  # Donut + budget bar
│       │   └── forms/
│       │       └── InvoiceUpload.tsx  # Drag-drop + result preview
│       ├── hooks/
│       │   └── useFinOps.ts           # All React Query hooks
│       ├── lib/
│       │   ├── api.ts                 # Axios client + all API functions
│       │   └── utils.ts               # IDR formatter, date utils, colors
│       └── types/
│           └── index.ts               # All TypeScript interfaces
│
└── docker/
    └── docker-compose.yml
```

## 3. AI Pipeline — Invoice Processing

```
User uploads PDF/Image
        │
        ▼
[Storage Upload]          → MinIO: /invoices/{uuid}_{filename}
        │
        ▼
[OCR Engine]              → PaddleOCR (primary) / Tesseract (fallback)
        │ raw text
        ▼
[NLP Extractor]
  Stage 1: Regex          → invoice_number, dates, amounts, line_items
  Stage 2: LLM fallback   → GPT-4o-mini if critical fields missing
        │ structured JSON
        ▼
[Anomaly Detector]
  Rule checks:            → duplicate, round_number, amount_spike, weekend_date
  Isolation Forest:       → statistical outlier scoring
        │ flags + risk_level
        ▼
[Journal Generator]       → Auto debit/credit entries (double-entry)
        │
        ▼
[Database Persist]        → invoices table with all extracted data
        │
        ▼
[Approval Trigger]        → Creates approval record if amount > threshold
```

## 4. AI Analyst Pipeline (RAG Pattern)

```
User question (natural language)
        │
        ▼
[Schema Context Injection] → DB schema + company_id injected into prompt
        │
        ▼
[LLM SQL Generation]       → GPT-4o-mini generates SELECT query
        │
        ▼
[SQL Safety Validator]     → Reject non-SELECT, inject company_id filter
        │
        ▼
[Async SQL Execution]      → SQLAlchemy executes against PostgreSQL
        │ raw rows
        ▼
[LLM Narrative Generator]  → GPT-4o-mini converts data to insight text
        │
        ▼
Response: {answer, sql, data}
```

## 5. API Endpoint Map

```
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/refresh
POST   /api/v1/auth/logout

GET    /api/v1/dashboard/
GET    /api/v1/dashboard/kpis

POST   /api/v1/invoices/upload          ← multipart/form-data
GET    /api/v1/invoices/
GET    /api/v1/invoices/{id}
PATCH  /api/v1/invoices/{id}

POST   /api/v1/transactions/
POST   /api/v1/transactions/bulk
GET    /api/v1/transactions/
GET    /api/v1/transactions/summary/by-category

POST   /api/v1/budgets/
GET    /api/v1/budgets/
GET    /api/v1/budgets/alerts
GET    /api/v1/budgets/ai-suggest

GET    /api/v1/vendors/
POST   /api/v1/vendors/
GET    /api/v1/vendors/scorecard
GET    /api/v1/vendors/{id}/pricing-trend
GET    /api/v1/vendors/{id}/alternatives

GET    /api/v1/approvals/pending
POST   /api/v1/approvals/{id}/action
POST   /api/v1/approvals/rules
GET    /api/v1/approvals/rules

POST   /api/v1/ai/analyst              ← NL question → insight
GET    /api/v1/ai/forecast             ← cashflow forecast
POST   /api/v1/ai/simulate             ← scenario simulation
GET    /api/v1/ai/scenarios

GET    /api/v1/tax/summary
GET    /api/v1/tax/records
POST   /api/v1/tax/calculate/ppn
POST   /api/v1/tax/calculate/pph23
```

## 6. Database Schema (Key Tables)

```sql
companies     → id, name, tax_id, currency, settings
users         → id, company_id, email, role[ENUM], is_active
departments   → id, company_id, name, head_user_id
vendors       → id, company_id, name, reliability_score, avg_delay_days
invoices      → id, company_id, vendor_id, invoice_number, total_amount,
                status[ENUM], risk_level[ENUM], extracted_data[JSONB],
                line_items[JSONB], journal_entries[JSONB], anomaly_flags[JSONB]
transactions  → id, company_id, type[ENUM], amount, category, transaction_date
budgets       → id, company_id, category, planned_amount, actual_amount,
                alert_threshold, ai_suggested
approvals     → id, company_id, invoice_id, status[ENUM], ai_risk_score,
                ai_flags[JSONB]
audit_logs    → id, company_id, user_id, action, resource_type, old_values[JSONB]
cashflow_forecasts → id, company_id, period_start, predicted_inflow,
                     predicted_outflow, confidence_score
tax_records   → id, company_id, tax_type, taxable_amount, tax_amount, status
scenarios     → id, company_id, name, assumptions[JSONB], results[JSONB]
```

## 7. Security Architecture

```
Request
  → Nginx (rate limit: 100 req/min per IP)
  → JWT Bearer validation (HS256, 60min expiry)
  → RBAC check: SUPER_ADMIN > COMPANY_ADMIN > FINANCE > MANAGER > VIEWER
  → company_id isolation (all queries scoped)
  → Audit log written for all mutations
  → Response
```

## 8. MVP Development Roadmap

### Phase 1 — Core (Week 1-2)
- [ ] Docker Compose up (postgres, redis, minio)
- [ ] Auth: register, login, JWT
- [ ] Invoice upload + OCR + basic extraction
- [ ] Transaction CRUD
- [ ] Dashboard KPIs

### Phase 2 — Intelligence (Week 3-4)
- [ ] LLM extraction fallback
- [ ] Anomaly detection rules
- [ ] Cashflow forecasting (Prophet)
- [ ] Budget management + alerts
- [ ] Approval workflow

### Phase 3 — AI Features (Week 5-6)
- [ ] AI Analyst chat (NL→SQL→narrative)
- [ ] Vendor scorecard + intelligence
- [ ] Scenario simulation engine
- [ ] Tax calculation automation

### Phase 4 — Production (Week 7-8)
- [ ] Nginx reverse proxy + SSL
- [ ] Redis caching for dashboard queries
- [ ] Background job queue (Celery/ARQ)
- [ ] Monitoring (Prometheus + Grafana)
- [ ] Multi-tenant isolation hardening

## 9. Scaling Strategy (Indonesia Market)

```
Phase A (0-100 companies):
  Single server, Docker Compose
  PostgreSQL single instance
  MinIO single node

Phase B (100-1000 companies):
  Kubernetes (GKE / EKS)
  PostgreSQL → RDS Multi-AZ
  Redis → ElastiCache cluster
  MinIO → S3
  CDN for frontend (CloudFront)

Phase C (1000+ companies):
  Read replicas per region (Jakarta, Singapore)
  Database sharding by company_id
  Separate AI processing cluster (GPU nodes for OCR)
  Event streaming (Kafka) for real-time updates
  Multi-region active-active deployment
```
