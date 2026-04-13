"""
Dashboard Service — Aggregates all KPIs for the main dashboard
"""
from datetime import date, timedelta
from decimal import Decimal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, case

from app.models import Transaction, TransactionType, Budget, Invoice, InvoiceStatus, CashflowForecast


async def get_kpis(db: AsyncSession, company_id: UUID, period_start: date, period_end: date) -> dict:
    """Core KPI metrics for the dashboard header."""

    # Revenue & Expenses
    result = await db.execute(
        select(
            Transaction.type,
            func.sum(Transaction.amount).label("total"),
        )
        .where(
            Transaction.company_id == company_id,
            Transaction.transaction_date.between(period_start, period_end),
        )
        .group_by(Transaction.type)
    )
    rows = result.fetchall()
    revenue = sum(float(r.total) for r in rows if r.type == TransactionType.INCOME)
    expenses = sum(float(r.total) for r in rows if r.type == TransactionType.EXPENSE)
    net_profit = revenue - expenses
    profit_margin = (net_profit / revenue * 100) if revenue > 0 else 0

    # Cash balance (sum of all transactions to date)
    balance_result = await db.execute(
        select(
            func.sum(
                case(
                    (Transaction.type == TransactionType.INCOME, Transaction.amount),
                    else_=-Transaction.amount,
                )
            )
        ).where(
            Transaction.company_id == company_id,
            Transaction.transaction_date <= period_end,
        )
    )
    cash_balance = float(balance_result.scalar() or 0)

    # Monthly burn rate (avg monthly expenses last 3 months)
    three_months_ago = period_end - timedelta(days=90)
    burn_result = await db.execute(
        select(func.sum(Transaction.amount))
        .where(
            Transaction.company_id == company_id,
            Transaction.type == TransactionType.EXPENSE,
            Transaction.transaction_date.between(three_months_ago, period_end),
        )
    )
    burn_total = float(burn_result.scalar() or 0)
    monthly_burn = burn_total / 3

    runway_months = round(cash_balance / monthly_burn, 1) if monthly_burn > 0 else None

    # Pending invoices
    pending_result = await db.execute(
        select(func.count(), func.sum(Invoice.total_amount))
        .where(
            Invoice.company_id == company_id,
            Invoice.status.in_([InvoiceStatus.PENDING, InvoiceStatus.PROCESSING]),
        )
    )
    pending_count, pending_amount = pending_result.one()

    return {
        "revenue": round(revenue, 2),
        "expenses": round(expenses, 2),
        "net_profit": round(net_profit, 2),
        "profit_margin_pct": round(profit_margin, 2),
        "cash_balance": round(cash_balance, 2),
        "monthly_burn": round(monthly_burn, 2),
        "runway_months": runway_months,
        "pending_invoices_count": int(pending_count or 0),
        "pending_invoices_amount": float(pending_amount or 0),
        "period_start": str(period_start),
        "period_end": str(period_end),
    }


async def get_cashflow_trend(db: AsyncSession, company_id: UUID, months: int = 12) -> list[dict]:
    """Monthly inflow/outflow trend for time-series chart."""
    end = date.today()
    start = (end.replace(day=1) - timedelta(days=months * 30)).replace(day=1)

    result = await db.execute(
        select(
            func.date_trunc("month", Transaction.transaction_date).label("month"),
            Transaction.type,
            func.sum(Transaction.amount).label("total"),
        )
        .where(
            Transaction.company_id == company_id,
            Transaction.transaction_date.between(start, end),
        )
        .group_by("month", Transaction.type)
        .order_by("month")
    )

    monthly: dict[str, dict] = {}
    for row in result.fetchall():
        key = str(row.month)[:7]  # "YYYY-MM"
        if key not in monthly:
            monthly[key] = {"period": key, "inflow": 0.0, "outflow": 0.0, "net": 0.0}
        if row.type == TransactionType.INCOME:
            monthly[key]["inflow"] = float(row.total)
        elif row.type == TransactionType.EXPENSE:
            monthly[key]["outflow"] = float(row.total)

    for v in monthly.values():
        v["net"] = round(v["inflow"] - v["outflow"], 2)

    return sorted(monthly.values(), key=lambda x: x["period"])


async def get_expense_breakdown(db: AsyncSession, company_id: UUID, period_start: date, period_end: date) -> list[dict]:
    """Expense breakdown by category for pie/donut chart."""
    result = await db.execute(
        select(
            Transaction.category,
            func.sum(Transaction.amount).label("total"),
        )
        .where(
            Transaction.company_id == company_id,
            Transaction.type == TransactionType.EXPENSE,
            Transaction.transaction_date.between(period_start, period_end),
            Transaction.category.isnot(None),
        )
        .group_by(Transaction.category)
        .order_by(func.sum(Transaction.amount).desc())
    )
    return [{"category": r.category, "amount": float(r.total)} for r in result.fetchall()]


async def get_budget_utilization(db: AsyncSession, company_id: UUID, period_start: date, period_end: date) -> list[dict]:
    """Budget vs actual for each department/category."""
    result = await db.execute(
        select(Budget)
        .where(
            Budget.company_id == company_id,
            Budget.period_start <= period_end,
            Budget.period_end >= period_start,
        )
    )
    budgets = result.scalars().all()
    return [
        {
            "id": str(b.id),
            "category": b.category,
            "planned": float(b.planned_amount),
            "actual": float(b.actual_amount),
            "utilization_pct": round(float(b.actual_amount) / float(b.planned_amount) * 100, 1) if b.planned_amount else 0,
            "over_budget": float(b.actual_amount) > float(b.planned_amount),
            "alert_threshold": float(b.alert_threshold),
        }
        for b in budgets
    ]
