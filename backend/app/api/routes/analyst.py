from datetime import date
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.core.security import get_current_user
from app.models import Transaction, TransactionType, User
from app.ai.analyst import answer
from app.ai.forecaster import forecast
from app.ai.simulator import simulate

router = APIRouter(prefix="/ai", tags=["AI"])


# ── Analyst Chat ──────────────────────────────────────────────────────────────

class AnalystQuestion(BaseModel):
    question: str


@router.post("/analyst")
async def ask_analyst(
    body: AnalystQuestion,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not body.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty")
    result = await answer(body.question, str(current_user.company_id), db)
    return result


# ── Cashflow Forecast ─────────────────────────────────────────────────────────

@router.get("/forecast")
async def cashflow_forecast(
    periods: int = Query(6, ge=1, le=12),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Generate cashflow forecast for next N months."""
    # Aggregate monthly historical data
    result = await db.execute(
        select(
            func.date_trunc("month", Transaction.transaction_date).label("month"),
            Transaction.type,
            func.sum(Transaction.amount).label("total"),
        )
        .where(Transaction.company_id == current_user.company_id)
        .group_by("month", Transaction.type)
        .order_by("month")
    )

    monthly: dict[str, dict] = {}
    for row in result.fetchall():
        key = str(row.month)[:7]
        if key not in monthly:
            monthly[key] = {"period": key, "inflow": 0.0, "outflow": 0.0}
        if row.type == TransactionType.INCOME:
            monthly[key]["inflow"] = float(row.total)
        elif row.type == TransactionType.EXPENSE:
            monthly[key]["outflow"] = float(row.total)

    monthly_list = sorted(monthly.values(), key=lambda x: x["period"])
    return await forecast(monthly_list, periods=periods)


# ── Scenario Simulation ───────────────────────────────────────────────────────

class ScenarioRequest(BaseModel):
    name: str
    assumptions: dict
    save: bool = False


@router.post("/simulate")
async def run_simulation(
    body: ScenarioRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Simulate financial impact of business decisions."""
    # Build baseline from last 3 months
    from datetime import timedelta
    end = date.today()
    start = end - timedelta(days=90)

    result = await db.execute(
        select(Transaction.type, func.sum(Transaction.amount).label("total"))
        .where(
            Transaction.company_id == current_user.company_id,
            Transaction.transaction_date.between(start, end),
        )
        .group_by(Transaction.type)
    )
    rows = result.fetchall()
    monthly_revenue = sum(float(r.total) for r in rows if r.type == TransactionType.INCOME) / 3
    monthly_expenses = sum(float(r.total) for r in rows if r.type == TransactionType.EXPENSE) / 3

    baseline = {
        "monthly_revenue": monthly_revenue,
        "monthly_expenses": monthly_expenses,
        "current_cash_balance": monthly_revenue * 3,  # simplified estimate
        "monthly_burn": max(monthly_expenses - monthly_revenue, 0),
    }

    simulation_result = simulate(body.assumptions, baseline)

    # Optionally persist scenario
    if body.save:
        from app.models import Scenario
        scenario = Scenario(
            company_id=current_user.company_id,
            name=body.name,
            assumptions=body.assumptions,
            results=simulation_result,
            created_by=current_user.id,
        )
        db.add(scenario)
        await db.flush()
        simulation_result["scenario_id"] = str(scenario.id)

    return simulation_result


@router.get("/scenarios")
async def list_scenarios(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from app.models import Scenario
    result = await db.execute(
        select(Scenario)
        .where(Scenario.company_id == current_user.company_id)
        .order_by(Scenario.created_at.desc())
        .limit(20)
    )
    scenarios = result.scalars().all()
    return [
        {
            "id": str(s.id),
            "name": s.name,
            "description": s.description,
            "assumptions": s.assumptions,
            "results": s.results,
            "created_at": str(s.created_at),
        }
        for s in scenarios
    ]
