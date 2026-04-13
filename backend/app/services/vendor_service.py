"""
Vendor Intelligence Service
Analyzes vendor performance: reliability, pricing trends, payment delays.
"""
from datetime import date, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_

from app.models import Vendor, Invoice, InvoiceStatus


async def get_vendor_scorecard(db: AsyncSession, company_id: UUID) -> list[dict]:
    """Rank all vendors by composite performance score."""
    result = await db.execute(
        select(Vendor).where(Vendor.company_id == company_id).order_by(Vendor.total_spend.desc())
    )
    vendors = result.scalars().all()

    scorecards = []
    for v in vendors:
        # Invoice stats
        inv_result = await db.execute(
            select(
                func.count().label("total_invoices"),
                func.avg(Invoice.total_amount).label("avg_amount"),
                func.sum(Invoice.total_amount).label("total_amount"),
            ).where(Invoice.vendor_id == v.id)
        )
        stats = inv_result.one()

        # Composite score: reliability (40%) + payment_terms (30%) + spend_efficiency (30%)
        reliability = float(v.reliability_score or 1.0)
        delay_penalty = min(float(v.avg_delay_days or 0) / 30, 1.0)  # normalize to 0-1
        composite_score = round(reliability * 0.7 - delay_penalty * 0.3, 3)

        scorecards.append({
            "id": str(v.id),
            "name": v.name,
            "total_spend": float(v.total_spend or 0),
            "avg_invoice_amount": round(float(stats.avg_amount or 0), 2),
            "total_invoices": int(stats.total_invoices or 0),
            "avg_delay_days": float(v.avg_delay_days or 0),
            "reliability_score": reliability,
            "composite_score": composite_score,
            "payment_terms_days": v.payment_terms,
            "risk_flag": composite_score < 0.5,
        })

    return sorted(scorecards, key=lambda x: x["composite_score"], reverse=True)


async def get_pricing_trend(db: AsyncSession, vendor_id: UUID, months: int = 6) -> list[dict]:
    """Monthly average invoice amount trend for a vendor."""
    start = date.today() - timedelta(days=months * 30)
    result = await db.execute(
        select(
            func.date_trunc("month", Invoice.invoice_date).label("month"),
            func.avg(Invoice.total_amount).label("avg_amount"),
            func.count().label("invoice_count"),
        )
        .where(
            Invoice.vendor_id == vendor_id,
            Invoice.invoice_date >= start,
            Invoice.status != InvoiceStatus.DUPLICATE,
        )
        .group_by("month")
        .order_by("month")
    )
    return [
        {
            "period": str(r.month)[:7],
            "avg_amount": round(float(r.avg_amount or 0), 2),
            "invoice_count": int(r.invoice_count),
        }
        for r in result.fetchall()
    ]


async def suggest_alternatives(db: AsyncSession, company_id: UUID, vendor_id: UUID) -> list[dict]:
    """Suggest better-performing vendors in the same spend category."""
    # Get target vendor's category from their invoices
    target_result = await db.execute(
        select(Vendor).where(Vendor.id == vendor_id)
    )
    target = target_result.scalar_one_or_none()
    if not target:
        return []

    # Find vendors with higher reliability and lower avg spend
    result = await db.execute(
        select(Vendor)
        .where(
            Vendor.company_id == company_id,
            Vendor.id != vendor_id,
            Vendor.reliability_score > (target.reliability_score or 0),
        )
        .order_by(Vendor.reliability_score.desc())
        .limit(3)
    )
    alternatives = result.scalars().all()
    return [
        {
            "id": str(v.id),
            "name": v.name,
            "reliability_score": float(v.reliability_score or 0),
            "avg_delay_days": float(v.avg_delay_days or 0),
            "total_spend": float(v.total_spend or 0),
            "reason": f"Higher reliability ({float(v.reliability_score or 0):.0%}) vs current vendor ({float(target.reliability_score or 0):.0%})",
        }
        for v in alternatives
    ]
