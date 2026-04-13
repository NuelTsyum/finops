from datetime import date
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func

from app.core.database import get_db
from app.core.security import get_current_user
from app.models import Transaction, TransactionType, User
from app.ai.classifier import classify

router = APIRouter(prefix="/transactions", tags=["Transactions"])


class TransactionCreate(BaseModel):
    type: TransactionType
    amount: float
    description: str
    transaction_date: date
    category: Optional[str] = None
    vendor_id: Optional[UUID] = None
    department_id: Optional[UUID] = None
    reference_no: Optional[str] = None
    tags: list[str] = []


class TransactionBulkCreate(BaseModel):
    transactions: list[TransactionCreate]


@router.post("/", status_code=201)
async def create_transaction(
    body: TransactionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    category = body.category
    if not category:
        result = classify(body.description)
        category = result["category"]

    txn = Transaction(
        company_id=current_user.company_id,
        type=body.type,
        amount=body.amount,
        description=body.description,
        transaction_date=body.transaction_date,
        category=category,
        vendor_id=body.vendor_id,
        department_id=body.department_id,
        reference_no=body.reference_no,
        tags=body.tags,
        created_by=current_user.id,
    )
    db.add(txn)
    await db.flush()
    return _serialize(txn)


@router.post("/bulk", status_code=201)
async def bulk_create(
    body: TransactionBulkCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    created = []
    for t in body.transactions:
        category = t.category or classify(t.description)["category"]
        txn = Transaction(
            company_id=current_user.company_id,
            type=t.type,
            amount=t.amount,
            description=t.description,
            transaction_date=t.transaction_date,
            category=category,
            vendor_id=t.vendor_id,
            department_id=t.department_id,
            reference_no=t.reference_no,
            tags=t.tags,
            created_by=current_user.id,
        )
        db.add(txn)
        created.append(txn)
    await db.flush()
    return {"created": len(created)}


@router.get("/")
async def list_transactions(
    type: Optional[TransactionType] = Query(None),
    category: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    filters = [Transaction.company_id == current_user.company_id]
    if type:
        filters.append(Transaction.type == type)
    if category:
        filters.append(Transaction.category == category)
    if date_from:
        filters.append(Transaction.transaction_date >= date_from)
    if date_to:
        filters.append(Transaction.transaction_date <= date_to)

    result = await db.execute(
        select(Transaction)
        .where(and_(*filters))
        .order_by(Transaction.transaction_date.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return {"items": [_serialize(t) for t in result.scalars().all()], "page": page}


@router.get("/summary/by-category")
async def category_summary(
    date_from: date = Query(...),
    date_to: date = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Transaction.type, Transaction.category, func.sum(Transaction.amount).label("total"))
        .where(
            Transaction.company_id == current_user.company_id,
            Transaction.transaction_date.between(date_from, date_to),
        )
        .group_by(Transaction.type, Transaction.category)
        .order_by(func.sum(Transaction.amount).desc())
    )
    return [{"type": r.type.value, "category": r.category, "total": float(r.total)} for r in result.fetchall()]


def _serialize(t: Transaction) -> dict:
    return {
        "id": str(t.id),
        "type": t.type.value,
        "amount": float(t.amount),
        "description": t.description,
        "transaction_date": str(t.transaction_date),
        "category": t.category,
        "vendor_id": str(t.vendor_id) if t.vendor_id else None,
        "department_id": str(t.department_id) if t.department_id else None,
        "reference_no": t.reference_no,
        "tags": t.tags or [],
        "created_at": str(t.created_at),
    }
