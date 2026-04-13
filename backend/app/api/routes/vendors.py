from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import get_current_user
from app.models import Vendor, User
from app.services.vendor_service import get_vendor_scorecard, get_pricing_trend, suggest_alternatives

router = APIRouter(prefix="/vendors", tags=["Vendors"])


class VendorCreate(BaseModel):
    name: str
    tax_id: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    payment_terms: int = 30


@router.post("/", status_code=201)
async def create_vendor(
    body: VendorCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    vendor = Vendor(
        company_id=current_user.company_id,
        name=body.name,
        tax_id=body.tax_id,
        email=body.email,
        phone=body.phone,
        address=body.address,
        payment_terms=body.payment_terms,
    )
    db.add(vendor)
    await db.flush()
    return _serialize(vendor)


@router.get("/")
async def list_vendors(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Vendor).where(Vendor.company_id == current_user.company_id).order_by(Vendor.name)
    )
    return [_serialize(v) for v in result.scalars().all()]


@router.get("/scorecard")
async def vendor_scorecard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """AI-ranked vendor performance scorecard."""
    return await get_vendor_scorecard(db, current_user.company_id)


@router.get("/{vendor_id}/pricing-trend")
async def pricing_trend(
    vendor_id: UUID,
    months: int = Query(6, ge=1, le=24),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_pricing_trend(db, vendor_id, months)


@router.get("/{vendor_id}/alternatives")
async def vendor_alternatives(
    vendor_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await suggest_alternatives(db, current_user.company_id, vendor_id)


def _serialize(v: Vendor) -> dict:
    return {
        "id": str(v.id),
        "name": v.name,
        "tax_id": v.tax_id,
        "email": v.email,
        "phone": v.phone,
        "payment_terms": v.payment_terms,
        "avg_delay_days": float(v.avg_delay_days or 0),
        "reliability_score": float(v.reliability_score or 1.0),
        "total_spend": float(v.total_spend or 0),
    }
