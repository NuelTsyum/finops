"""
FinOps OS — SQLAlchemy ORM Models
All models map 1:1 to the PostgreSQL schema in 001_initial_schema.sql
"""
import enum
from datetime import datetime, date
from decimal import Decimal
from typing import Optional
from uuid import UUID, uuid4

from sqlalchemy import (
    Boolean, Column, Date, DateTime, Enum, ForeignKey,
    Integer, Numeric, String, Text, UniqueConstraint, func,
)
from sqlalchemy.dialects.postgresql import ARRAY, INET, JSONB, UUID as PGUUID
from sqlalchemy.orm import relationship

from app.core.database import Base


# ── Enums ────────────────────────────────────────────────────────────────────

class UserRole(str, enum.Enum):
    SUPER_ADMIN = "SUPER_ADMIN"
    COMPANY_ADMIN = "COMPANY_ADMIN"
    FINANCE = "FINANCE"
    MANAGER = "MANAGER"
    VIEWER = "VIEWER"


class ApprovalStatus(str, enum.Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    ESCALATED = "ESCALATED"


class TransactionType(str, enum.Enum):
    INCOME = "INCOME"
    EXPENSE = "EXPENSE"
    TRANSFER = "TRANSFER"


class InvoiceStatus(str, enum.Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    APPROVED = "APPROVED"
    PAID = "PAID"
    REJECTED = "REJECTED"
    DUPLICATE = "DUPLICATE"


class BudgetPeriod(str, enum.Enum):
    MONTHLY = "MONTHLY"
    QUARTERLY = "QUARTERLY"
    YEARLY = "YEARLY"


class RiskLevel(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


# ── Company ───────────────────────────────────────────────────────────────────

class Company(Base):
    __tablename__ = "companies"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    name = Column(String(255), nullable=False)
    tax_id = Column(String(50), unique=True)
    industry = Column(String(100))
    currency = Column(String(3), default="IDR")
    fiscal_year_start = Column(Integer, default=1)
    settings = Column(JSONB, default=dict)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    users = relationship("User", back_populates="company", lazy="select")
    departments = relationship("Department", back_populates="company", lazy="select")
    vendors = relationship("Vendor", back_populates="company", lazy="select")
    invoices = relationship("Invoice", back_populates="company", lazy="select")
    transactions = relationship("Transaction", back_populates="company", lazy="select")
    budgets = relationship("Budget", back_populates="company", lazy="select")


# ── User ──────────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    company_id = Column(PGUUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(Text, nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), nullable=False, default=UserRole.VIEWER)
    department = Column(String(100))
    is_active = Column(Boolean, default=True)
    last_login = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    company = relationship("Company", back_populates="users")


# ── Department ────────────────────────────────────────────────────────────────

class Department(Base):
    __tablename__ = "departments"
    __table_args__ = (UniqueConstraint("company_id", "name"),)

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    company_id = Column(PGUUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False)
    head_user_id = Column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    company = relationship("Company", back_populates="departments")


# ── Vendor ────────────────────────────────────────────────────────────────────

class Vendor(Base):
    __tablename__ = "vendors"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    company_id = Column(PGUUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    tax_id = Column(String(50))
    email = Column(String(255))
    phone = Column(String(50))
    address = Column(Text)
    payment_terms = Column(Integer, default=30)
    avg_delay_days = Column(Numeric(5, 2), default=0)
    reliability_score = Column(Numeric(3, 2), default=1.0)
    total_spend = Column(Numeric(18, 2), default=0)
    metadata_ = Column("metadata", JSONB, default=dict)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    company = relationship("Company", back_populates="vendors")
    invoices = relationship("Invoice", back_populates="vendor", lazy="select")


# ── Invoice ───────────────────────────────────────────────────────────────────

class Invoice(Base):
    __tablename__ = "invoices"
    __table_args__ = (UniqueConstraint("company_id", "invoice_number", "vendor_id"),)

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    company_id = Column(PGUUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    vendor_id = Column(PGUUID(as_uuid=True), ForeignKey("vendors.id"))
    invoice_number = Column(String(100), nullable=False)
    invoice_date = Column(Date, nullable=False)
    due_date = Column(Date)
    subtotal = Column(Numeric(18, 2), default=0)
    tax_amount = Column(Numeric(18, 2), default=0)
    total_amount = Column(Numeric(18, 2), default=0)
    currency = Column(String(3), default="IDR")
    status = Column(Enum(InvoiceStatus), default=InvoiceStatus.PENDING)
    file_url = Column(Text)
    ocr_raw_text = Column(Text)
    extracted_data = Column(JSONB, default=dict)
    line_items = Column(JSONB, default=list)
    journal_entries = Column(JSONB, default=list)
    duplicate_of = Column(PGUUID(as_uuid=True), ForeignKey("invoices.id"))
    anomaly_flags = Column(JSONB, default=list)
    risk_level = Column(Enum(RiskLevel), default=RiskLevel.LOW)
    uploaded_by = Column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    approved_by = Column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    company = relationship("Company", back_populates="invoices")
    vendor = relationship("Vendor", back_populates="invoices")


# ── Transaction ───────────────────────────────────────────────────────────────

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    company_id = Column(PGUUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    invoice_id = Column(PGUUID(as_uuid=True), ForeignKey("invoices.id"))
    department_id = Column(PGUUID(as_uuid=True), ForeignKey("departments.id"))
    type = Column(Enum(TransactionType), nullable=False)
    category = Column(String(100))
    subcategory = Column(String(100))
    amount = Column(Numeric(18, 2), nullable=False)
    currency = Column(String(3), default="IDR")
    description = Column(Text)
    transaction_date = Column(Date, nullable=False)
    reference_no = Column(String(100))
    vendor_id = Column(PGUUID(as_uuid=True), ForeignKey("vendors.id"))
    tags = Column(ARRAY(Text), default=list)
    metadata_ = Column("metadata", JSONB, default=dict)
    created_by = Column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    company = relationship("Company", back_populates="transactions")


# ── Budget ────────────────────────────────────────────────────────────────────

class Budget(Base):
    __tablename__ = "budgets"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    company_id = Column(PGUUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    department_id = Column(PGUUID(as_uuid=True), ForeignKey("departments.id"))
    category = Column(String(100))
    period = Column(Enum(BudgetPeriod), nullable=False)
    period_start = Column(Date, nullable=False)
    period_end = Column(Date, nullable=False)
    planned_amount = Column(Numeric(18, 2), nullable=False)
    actual_amount = Column(Numeric(18, 2), default=0)
    alert_threshold = Column(Numeric(5, 2), default=80.0)
    ai_suggested = Column(Numeric(18, 2))
    notes = Column(Text)
    created_by = Column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    company = relationship("Company", back_populates="budgets")


# ── Approval Rule & Approval ──────────────────────────────────────────────────

class ApprovalRule(Base):
    __tablename__ = "approval_rules"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    company_id = Column(PGUUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    min_amount = Column(Numeric(18, 2), default=0)
    max_amount = Column(Numeric(18, 2))
    required_role = Column(Enum(UserRole), nullable=False)
    department_id = Column(PGUUID(as_uuid=True), ForeignKey("departments.id"))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Approval(Base):
    __tablename__ = "approvals"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    company_id = Column(PGUUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    invoice_id = Column(PGUUID(as_uuid=True), ForeignKey("invoices.id"))
    transaction_id = Column(PGUUID(as_uuid=True), ForeignKey("transactions.id"))
    rule_id = Column(PGUUID(as_uuid=True), ForeignKey("approval_rules.id"))
    status = Column(Enum(ApprovalStatus), default=ApprovalStatus.PENDING)
    requested_by = Column(PGUUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    assigned_to = Column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    reviewed_by = Column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    amount = Column(Numeric(18, 2), nullable=False)
    notes = Column(Text)
    ai_risk_score = Column(Numeric(3, 2))
    ai_flags = Column(JSONB, default=list)
    reviewed_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ── Audit Log ─────────────────────────────────────────────────────────────────

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    company_id = Column(PGUUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    action = Column(String(100), nullable=False)
    resource_type = Column(String(100), nullable=False)
    resource_id = Column(PGUUID(as_uuid=True))
    old_values = Column(JSONB)
    new_values = Column(JSONB)
    ip_address = Column(INET)
    user_agent = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ── Cashflow Forecast ─────────────────────────────────────────────────────────

class CashflowForecast(Base):
    __tablename__ = "cashflow_forecasts"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    company_id = Column(PGUUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    forecast_date = Column(Date, nullable=False)
    period_start = Column(Date, nullable=False)
    period_end = Column(Date, nullable=False)
    predicted_inflow = Column(Numeric(18, 2))
    predicted_outflow = Column(Numeric(18, 2))
    predicted_balance = Column(Numeric(18, 2))
    confidence_score = Column(Numeric(3, 2))
    model_version = Column(String(50))
    actual_balance = Column(Numeric(18, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ── Tax Record ────────────────────────────────────────────────────────────────

class TaxRecord(Base):
    __tablename__ = "tax_records"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    company_id = Column(PGUUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    tax_type = Column(String(50), nullable=False)
    period_start = Column(Date, nullable=False)
    period_end = Column(Date, nullable=False)
    taxable_amount = Column(Numeric(18, 2), nullable=False)
    tax_rate = Column(Numeric(5, 4), nullable=False)
    tax_amount = Column(Numeric(18, 2), nullable=False)
    status = Column(String(50), default="DRAFT")
    due_date = Column(Date)
    filed_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ── Scenario ──────────────────────────────────────────────────────────────────

class Scenario(Base):
    __tablename__ = "scenarios"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    company_id = Column(PGUUID(as_uuid=True), ForeignKey("companies.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    assumptions = Column(JSONB, nullable=False, default=dict)
    results = Column(JSONB, default=dict)
    created_by = Column(PGUUID(as_uuid=True), ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ── Refresh Token ─────────────────────────────────────────────────────────────

class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    user_id = Column(PGUUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token_hash = Column(Text, nullable=False, unique=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    revoked = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
