from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models import Approval, ApprovalStatus, ApprovalRule, AuditLog, User, UserRole

router = APIRouter(prefix="/approvals", tags=["Approvals"])


class ApprovalAction(BaseModel):
    action: ApprovalStatus  # APPROVED or REJECTED
    notes: Optional[str] = None


class ApprovalRuleCreate(BaseModel):
    name: str
    min_amount: float = 0
    max_amount: Optional[float] = None
    required_role: UserRole
    department_id: Optional[UUID] = None


@router.get("/pending")
async def list_pending(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Approval).where(
            Approval.company_id == current_user.company_id,
            Approval.status == ApprovalStatus.PENDING,
            Approval.assigned_to == current_user.id,
        ).order_by(Approval.created_at.asc())
    )
    return [_serialize(a) for a in result.scalars().all()]


@router.post("/{approval_id}/action")
async def process_approval(
    approval_id: UUID,
    body: ApprovalAction,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if body.action not in (ApprovalStatus.APPROVED, ApprovalStatus.REJECTED):
        raise HTTPException(status_code=400, detail="Action must be APPROVED or REJECTED")

    result = await db.execute(
        select(Approval).where(
            Approval.id == approval_id,
            Approval.company_id == current_user.company_id,
        )
    )
    approval = result.scalar_one_or_none()
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    if approval.status != ApprovalStatus.PENDING:
        raise HTTPException(status_code=409, detail="Approval already processed")

    approval.status = body.action
    approval.reviewed_by = current_user.id
    approval.reviewed_at = datetime.now(timezone.utc)
    approval.notes = body.notes

    # Audit
    db.add(AuditLog(
        company_id=current_user.company_id,
        user_id=current_user.id,
        action=body.action.value,
        resource_type="approval",
        resource_id=approval.id,
        new_values={"status": body.action.value, "notes": body.notes},
    ))
    await db.flush()
    return _serialize(approval)


@router.post("/rules", status_code=201)
async def create_rule(
    body: ApprovalRuleCreate,
    current_user: User = Depends(require_roles("COMPANY_ADMIN")),
    db: AsyncSession = Depends(get_db),
):
    rule = ApprovalRule(
        company_id=current_user.company_id,
        name=body.name,
        min_amount=body.min_amount,
        max_amount=body.max_amount,
        required_role=body.required_role,
        department_id=body.department_id,
    )
    db.add(rule)
    await db.flush()
    return {"id": str(rule.id), "name": rule.name, "min_amount": float(rule.min_amount or 0)}


@router.get("/rules")
async def list_rules(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ApprovalRule).where(
            ApprovalRule.company_id == current_user.company_id,
            ApprovalRule.is_active == True,
        )
    )
    rules = result.scalars().all()
    return [
        {
            "id": str(r.id),
            "name": r.name,
            "min_amount": float(r.min_amount or 0),
            "max_amount": float(r.max_amount) if r.max_amount else None,
            "required_role": r.required_role.value,
        }
        for r in rules
    ]


def _serialize(a: Approval) -> dict:
    return {
        "id": str(a.id),
        "invoice_id": str(a.invoice_id) if a.invoice_id else None,
        "transaction_id": str(a.transaction_id) if a.transaction_id else None,
        "status": a.status.value,
        "amount": float(a.amount),
        "ai_risk_score": float(a.ai_risk_score) if a.ai_risk_score else None,
        "ai_flags": a.ai_flags or [],
        "notes": a.notes,
        "requested_by": str(a.requested_by),
        "assigned_to": str(a.assigned_to) if a.assigned_to else None,
        "reviewed_at": str(a.reviewed_at) if a.reviewed_at else None,
        "created_at": str(a.created_at),
    }
