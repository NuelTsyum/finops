-- ============================================================
-- FinOps OS — Complete Database Schema
-- PostgreSQL 15+
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE user_role AS ENUM ('SUPER_ADMIN', 'COMPANY_ADMIN', 'FINANCE', 'MANAGER', 'VIEWER');
CREATE TYPE approval_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'ESCALATED');
CREATE TYPE transaction_type AS ENUM ('INCOME', 'EXPENSE', 'TRANSFER');
CREATE TYPE invoice_status AS ENUM ('PENDING', 'PROCESSING', 'APPROVED', 'PAID', 'REJECTED', 'DUPLICATE');
CREATE TYPE budget_period AS ENUM ('MONTHLY', 'QUARTERLY', 'YEARLY');
CREATE TYPE risk_level AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- ============================================================
-- COMPANIES
-- ============================================================
CREATE TABLE companies (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(255) NOT NULL,
    tax_id          VARCHAR(50) UNIQUE,
    industry        VARCHAR(100),
    currency        CHAR(3) DEFAULT 'IDR',
    fiscal_year_start INT DEFAULT 1, -- month number
    settings        JSONB DEFAULT '{}',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   TEXT NOT NULL,
    full_name       VARCHAR(255) NOT NULL,
    role            user_role NOT NULL DEFAULT 'VIEWER',
    department      VARCHAR(100),
    is_active       BOOLEAN DEFAULT TRUE,
    last_login      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_company ON users(company_id);
CREATE INDEX idx_users_email ON users(email);

-- ============================================================
-- DEPARTMENTS
-- ============================================================
CREATE TABLE departments (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,
    head_user_id    UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(company_id, name)
);

-- ============================================================
-- VENDORS
-- ============================================================
CREATE TABLE vendors (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name            VARCHAR(255) NOT NULL,
    tax_id          VARCHAR(50),
    email           VARCHAR(255),
    phone           VARCHAR(50),
    address         TEXT,
    payment_terms   INT DEFAULT 30, -- days
    avg_delay_days  DECIMAL(5,2) DEFAULT 0,
    reliability_score DECIMAL(3,2) DEFAULT 1.0, -- 0.0 to 1.0
    total_spend     DECIMAL(18,2) DEFAULT 0,
    metadata        JSONB DEFAULT '{}',
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_vendors_company ON vendors(company_id);

-- ============================================================
-- INVOICES
-- ============================================================
CREATE TABLE invoices (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    vendor_id       UUID REFERENCES vendors(id),
    invoice_number  VARCHAR(100) NOT NULL,
    invoice_date    DATE NOT NULL,
    due_date        DATE,
    subtotal        DECIMAL(18,2) NOT NULL DEFAULT 0,
    tax_amount      DECIMAL(18,2) NOT NULL DEFAULT 0,
    total_amount    DECIMAL(18,2) NOT NULL DEFAULT 0,
    currency        CHAR(3) DEFAULT 'IDR',
    status          invoice_status DEFAULT 'PENDING',
    file_url        TEXT,
    ocr_raw_text    TEXT,
    extracted_data  JSONB DEFAULT '{}', -- full OCR extraction
    line_items      JSONB DEFAULT '[]', -- [{description, qty, unit_price, amount}]
    journal_entries JSONB DEFAULT '[]', -- [{account, debit, credit}]
    duplicate_of    UUID REFERENCES invoices(id),
    anomaly_flags   JSONB DEFAULT '[]',
    risk_level      risk_level DEFAULT 'LOW',
    uploaded_by     UUID REFERENCES users(id),
    approved_by     UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(company_id, invoice_number, vendor_id)
);

CREATE INDEX idx_invoices_company ON invoices(company_id);
CREATE INDEX idx_invoices_vendor ON invoices(vendor_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_date ON invoices(invoice_date);

-- ============================================================
-- TRANSACTIONS
-- ============================================================
CREATE TABLE transactions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    invoice_id      UUID REFERENCES invoices(id),
    department_id   UUID REFERENCES departments(id),
    type            transaction_type NOT NULL,
    category        VARCHAR(100),
    subcategory     VARCHAR(100),
    amount          DECIMAL(18,2) NOT NULL,
    currency        CHAR(3) DEFAULT 'IDR',
    description     TEXT,
    transaction_date DATE NOT NULL,
    reference_no    VARCHAR(100),
    vendor_id       UUID REFERENCES vendors(id),
    tags            TEXT[] DEFAULT '{}',
    metadata        JSONB DEFAULT '{}',
    created_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_transactions_company ON transactions(company_id);
CREATE INDEX idx_transactions_date ON transactions(transaction_date);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_category ON transactions(category);

-- ============================================================
-- BUDGETS
-- ============================================================
CREATE TABLE budgets (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    department_id   UUID REFERENCES departments(id),
    category        VARCHAR(100),
    period          budget_period NOT NULL,
    period_start    DATE NOT NULL,
    period_end      DATE NOT NULL,
    planned_amount  DECIMAL(18,2) NOT NULL,
    actual_amount   DECIMAL(18,2) DEFAULT 0,
    alert_threshold DECIMAL(5,2) DEFAULT 80.0, -- % of budget
    ai_suggested    DECIMAL(18,2), -- AI recommended budget
    notes           TEXT,
    created_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_budgets_company ON budgets(company_id);
CREATE INDEX idx_budgets_period ON budgets(period_start, period_end);

-- ============================================================
-- APPROVAL WORKFLOWS
-- ============================================================
CREATE TABLE approval_rules (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name            VARCHAR(255) NOT NULL,
    min_amount      DECIMAL(18,2) DEFAULT 0,
    max_amount      DECIMAL(18,2),
    required_role   user_role NOT NULL,
    department_id   UUID REFERENCES departments(id),
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE approvals (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    invoice_id      UUID REFERENCES invoices(id),
    transaction_id  UUID REFERENCES transactions(id),
    rule_id         UUID REFERENCES approval_rules(id),
    status          approval_status DEFAULT 'PENDING',
    requested_by    UUID NOT NULL REFERENCES users(id),
    assigned_to     UUID REFERENCES users(id),
    reviewed_by     UUID REFERENCES users(id),
    amount          DECIMAL(18,2) NOT NULL,
    notes           TEXT,
    ai_risk_score   DECIMAL(3,2), -- 0.0 to 1.0
    ai_flags        JSONB DEFAULT '[]',
    reviewed_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_approvals_company ON approvals(company_id);
CREATE INDEX idx_approvals_status ON approvals(status);
CREATE INDEX idx_approvals_assigned ON approvals(assigned_to);

-- ============================================================
-- AUDIT LOGS
-- ============================================================
CREATE TABLE audit_logs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    user_id         UUID REFERENCES users(id),
    action          VARCHAR(100) NOT NULL, -- CREATE, UPDATE, DELETE, APPROVE, etc.
    resource_type   VARCHAR(100) NOT NULL, -- invoice, transaction, budget, etc.
    resource_id     UUID,
    old_values      JSONB,
    new_values      JSONB,
    ip_address      INET,
    user_agent      TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_company ON audit_logs(company_id);
CREATE INDEX idx_audit_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at);

-- ============================================================
-- CASHFLOW FORECASTS
-- ============================================================
CREATE TABLE cashflow_forecasts (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    forecast_date   DATE NOT NULL,
    period_start    DATE NOT NULL,
    period_end      DATE NOT NULL,
    predicted_inflow  DECIMAL(18,2),
    predicted_outflow DECIMAL(18,2),
    predicted_balance DECIMAL(18,2),
    confidence_score  DECIMAL(3,2),
    model_version   VARCHAR(50),
    actual_balance  DECIMAL(18,2), -- filled in retrospectively
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_forecasts_company ON cashflow_forecasts(company_id);

-- ============================================================
-- TAX RECORDS
-- ============================================================
CREATE TABLE tax_records (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    tax_type        VARCHAR(50) NOT NULL, -- PPN, PPh21, PPh23, etc.
    period_start    DATE NOT NULL,
    period_end      DATE NOT NULL,
    taxable_amount  DECIMAL(18,2) NOT NULL,
    tax_rate        DECIMAL(5,4) NOT NULL,
    tax_amount      DECIMAL(18,2) NOT NULL,
    status          VARCHAR(50) DEFAULT 'DRAFT', -- DRAFT, FILED, PAID
    due_date        DATE,
    filed_at        TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SCENARIO SIMULATIONS
-- ============================================================
CREATE TABLE scenarios (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name            VARCHAR(255) NOT NULL,
    description     TEXT,
    assumptions     JSONB NOT NULL DEFAULT '{}', -- {hire_count, salary, marketing_increase, etc.}
    results         JSONB DEFAULT '{}', -- {profit_impact, cashflow_impact, runway_months}
    created_by      UUID REFERENCES users(id),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- REFRESH TOKENS
-- ============================================================
CREATE TABLE refresh_tokens (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash      TEXT NOT NULL UNIQUE,
    expires_at      TIMESTAMPTZ NOT NULL,
    revoked         BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TRIGGERS: updated_at auto-update
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_companies_updated BEFORE UPDATE ON companies FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_invoices_updated BEFORE UPDATE ON invoices FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_budgets_updated BEFORE UPDATE ON budgets FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_vendors_updated BEFORE UPDATE ON vendors FOR EACH ROW EXECUTE FUNCTION update_updated_at();
