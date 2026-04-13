from datetime import date
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import get_current_user
from app.models import TaxRecord, Transaction, User
from app.ai.tax import generate_tax_summary, calculate_ppn, calculate_pph23

router = APIRouter(prefix="/tax", tags=["Tax"])


@router.get("/summary")
async def tax_summary(
    period_start: date = Query(...),
    period_end: date = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Auto-calculate tax obligations from transactions in a period."""
    result = await db.execute(
        select(Transaction).where(
            Transaction.company_id == current_user.company_id,
            Transaction.transaction_date.between(period_start, period_end),
        )
    )
    transactions = [
        {"type": t.type.value, "category": t.category, "amount": float(t.amount)}
        for t in result.scalars().all()
    ]
    summaries = generate_tax_summary(transactions, period_start, period_end)
    return {"period_start": str(period_start), "period_end": str(period_end), "obligations": summaries}


@router.get("/records")
async def list_tax_records(
    tax_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from sqlalchemy import and_
    filters = [TaxRecord.company_id == current_user.company_id]
    if tax_type:
        filters.append(TaxRecord.tax_type == tax_type)
    if status:
        filters.append(TaxRecord.status == status)

    result = await db.execute(select(TaxRecord).where(and_(*filters)).order_by(TaxRecord.period_start.desc()))
    records = result.scalars().all()
    return [
        {
            "id": str(r.id),
            "tax_type": r.tax_type,
            "period_start": str(r.period_start),
            "period_end": str(r.period_end),
            "taxable_amount": float(r.taxable_amount),
            "tax_rate": float(r.tax_rate),
            "tax_amount": float(r.tax_amount),
            "status": r.status,
            "due_date": str(r.due_date) if r.due_date else None,
        }
        for r in records
    ]


@router.post("/calculate/ppn")
async def calc_ppn(taxable_amount: float, current_user: User = Depends(get_current_user)):
    from decimal import Decimal
    return calculate_ppn(Decimal(str(taxable_amount)))


@router.post("/calculate/pph23")
async def calc_pph23(
    service_amount: float,
    is_royalty: bool = False,
    current_user: User = Depends(get_current_user),
):
    from decimal import Decimal
    return calculate_pph23(Decimal(str(service_amount)), is_royalty)
