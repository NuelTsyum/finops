from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models import User
from app.services.dashboard_service import (
    get_kpis, get_cashflow_trend, get_expense_breakdown, get_budget_utilization
)

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/")
async def dashboard_overview(
    period_start: date = Query(default_factory=lambda: date.today().replace(day=1)),
    period_end: date = Query(default_factory=date.today),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Single endpoint returning all dashboard data to minimize round-trips."""
    kpis = await get_kpis(db, current_user.company_id, period_start, period_end)
    cashflow_trend = await get_cashflow_trend(db, current_user.company_id, months=12)
    expense_breakdown = await get_expense_breakdown(db, current_user.company_id, period_start, period_end)
    budget_utilization = await get_budget_utilization(db, current_user.company_id, period_start, period_end)

    return {
        "kpis": kpis,
        "cashflow_trend": cashflow_trend,
        "expense_breakdown": expense_breakdown,
        "budget_utilization": budget_utilization,
    }


@router.get("/kpis")
async def kpis_only(
    period_start: date = Query(default_factory=lambda: date.today().replace(day=1)),
    period_end: date = Query(default_factory=date.today),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_kpis(db, current_user.company_id, period_start, period_end)
