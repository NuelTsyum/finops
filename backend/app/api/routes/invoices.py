from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models import Invoice, InvoiceStatus, User
from app.services.invoice_service import process_invoice

router = APIRouter(prefix="/invoices", tags=["Invoices"])

ALLOWED_TYPES = {"application/pdf", "image/jpeg", "image/png", "image/webp", "image/tiff"}
MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB


class InvoiceUpdateRequest(BaseModel):
    status: Optional[InvoiceStatus] = None
    notes: Optional[str] = None


@router.post("/upload", status_code=201)
async def upload_invoice(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail=f"Unsupported file type: {file.content_type}")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large (max 20MB)")

    invoice = await process_invoice(
        db=db,
        company_id=current_user.company_id,
        user_id=current_user.id,
        file_bytes=file_bytes,
        filename=file.filename,
        content_type=file.content_type,
    )
    return _serialize(invoice)


@router.get("/")
async def list_invoices(
    status: Optional[InvoiceStatus] = Query(None),
    vendor_id: Optional[UUID] = Query(None),
    risk_level: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    filters = [Invoice.company_id == current_user.company_id]
    if status:
        filters.append(Invoice.status == status)
    if vendor_id:
        filters.append(Invoice.vendor_id == vendor_id)
    if risk_level:
        filters.append(Invoice.risk_level == risk_level)

    result = await db.execute(
        select(Invoice)
        .where(and_(*filters))
        .order_by(Invoice.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    invoices = result.scalars().all()
    return {"items": [_serialize(i) for i in invoices], "page": page, "page_size": page_size}


@router.get("/{invoice_id}")
async def get_invoice(
    invoice_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    invoice = await _get_or_404(db, invoice_id, current_user.company_id)
    return _serialize(invoice)


@router.patch("/{invoice_id}")
async def update_invoice(
    invoice_id: UUID,
    body: InvoiceUpdateRequest,
    current_user: User = Depends(require_roles("COMPANY_ADMIN", "FINANCE")),
    db: AsyncSession = Depends(get_db),
):
    invoice = await _get_or_404(db, invoice_id, current_user.company_id)
    if body.status:
        invoice.status = body.status
    await db.flush()
    return _serialize(invoice)


async def _get_or_404(db: AsyncSession, invoice_id: UUID, company_id: UUID) -> Invoice:
    result = await db.execute(
        select(Invoice).where(Invoice.id == invoice_id, Invoice.company_id == company_id)
    )
    invoice = result.scalar_one_or_none()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice


def _serialize(i: Invoice) -> dict:
    return {
        "id": str(i.id),
        "invoice_number": i.invoice_number,
        "vendor_id": str(i.vendor_id) if i.vendor_id else None,
        "invoice_date": str(i.invoice_date) if i.invoice_date else None,
        "due_date": str(i.due_date) if i.due_date else None,
        "subtotal": float(i.subtotal or 0),
        "tax_amount": float(i.tax_amount or 0),
        "total_amount": float(i.total_amount or 0),
        "currency": i.currency,
        "status": i.status.value if i.status else None,
        "risk_level": i.risk_level.value if i.risk_level else None,
        "anomaly_flags": i.anomaly_flags or [],
        "line_items": i.line_items or [],
        "journal_entries": i.journal_entries or [],
        "file_url": i.file_url,
        "created_at": str(i.created_at),
    }
