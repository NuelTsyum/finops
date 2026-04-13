from datetime import date
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models import Budget, BudgetPeriod, Transaction, TransactionType, User

router = APIRouter(prefix="/budgets", tags=["Budgets"])


class BudgetCreate(BaseModel):
    category: str
    period: BudgetPeriod
    period_start: date
    period_end: date
    planned_amount: float
    department_id: Optional[UUID] = None
    alert_threshold: float = 80.0
    notes: Optional[str] = None


@router.post("/", status_code=201)
async def create_budget(
    body: BudgetCreate,
    current_user: User = Depends(require_roles("COMPANY_ADMIN", "FINANCE", "MANAGER")),
    db: AsyncSession = Depends(get_db),
):
    budget = Budget(
        company_id=current_user.company_id,
        category=body.category,
        period=body.period,
        period_start=body.period_start,
        period_end=body.period_end,
        planned_amount=body.planned_amount,
        department_id=body.department_id,
        alert_threshold=body.alert_threshold,
        notes=body.notes,
        created_by=current_user.id,
    )
    db.add(budget)
    await db.flush()
    return _serialize(budget)


@router.get("/")
async def list_budgets(
    period_start: Optional[date] = Query(None),
    period_end: Optional[date] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    filters = [Budget.company_id == current_user.company_id]
    if period_start:
        filters.append(Budget.period_end >= period_start)
    if period_end:
        filters.append(Budget.period_start <= period_end)

    result = await db.execute(select(Budget).where(and_(*filters)).order_by(Budget.period_start.desc()))
    return [_serialize(b) for b in result.scalars().all()]


@router.get("/alerts")
async def over_budget_alerts(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return budgets that have exceeded their alert threshold."""
    result = await db.execute(
        select(Budget).where(Budget.company_id == current_user.company_id)
    )
    budgets = result.scalars().all()
    alerts = []
    for b in budgets:
        if b.planned_amount and b.planned_amount > 0:
            utilization = float(b.actual_amount or 0) / float(b.planned_amount) * 100
            if utilization >= float(b.alert_threshold or 80):
                alerts.append({
                    **_serialize(b),
                    "utilization_pct": round(utilization, 1),
                    "over_budget": utilization > 100,
                })
    return alerts


@router.get("/ai-suggest")
async def ai_budget_suggestion(
    category: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Suggest budget based on 6-month historical average for a category."""
    from datetime import timedelta
    from sqlalchemy import func
    end = date.today()
    start = end - timedelta(days=180)

    result = await db.execute(
        select(func.avg(Transaction.amount).label("avg"), func.count().label("count"))
        .where(
            Transaction.company_id == current_user.company_id,
            Transaction.type == TransactionType.EXPENSE,
            Transaction.category == category,
            Transaction.transaction_date.between(start, end),
        )
    )
    row = result.one()
    avg = float(row.avg or 0)
    # Suggest 10% buffer above historical average
    suggested = round(avg * 1.10, 2)
    return {
        "category": category,
        "historical_avg_monthly": round(avg, 2),
        "suggested_budget": suggested,
        "based_on_months": 6,
        "sample_count": int(row.count or 0),
    }


def _serialize(b: Budget) -> dict:
    return {
        "id": str(b.id),
        "category": b.category,
        "period": b.period.value,
        "period_start": str(b.period_start),
        "period_end": str(b.period_end),
        "planned_amount": float(b.planned_amount),
        "actual_amount": float(b.actual_amount or 0),
        "alert_threshold": float(b.alert_threshold or 80),
        "ai_suggested": float(b.ai_suggested) if b.ai_suggested else None,
        "notes": b.notes,
        "department_id": str(b.department_id) if b.department_id else None,
    }
