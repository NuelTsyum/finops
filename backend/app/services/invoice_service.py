"""
Invoice Service — Full processing pipeline orchestration
"""
import hashlib
import logging
from datetime import date
from decimal import Decimal
from typing import Optional
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.models import Invoice, InvoiceStatus, RiskLevel, Vendor, AuditLog
from app.ai.ocr import extract_text
from app.ai.extractor import extract
from app.ai.anomaly import run_rule_checks, assess_risk
from app.core.storage import upload_file

logger = logging.getLogger(__name__)


def _generate_journal_entries(data: dict) -> list[dict]:
    """Auto-generate double-entry journal from invoice data."""
    total = float(data.get("total_amount", 0))
    tax = float(data.get("tax_amount", 0))
    subtotal = float(data.get("subtotal", total - tax))
    entries = [
        {"account": "Accounts Payable", "debit": 0, "credit": total},
        {"account": "Expense / COGS", "debit": subtotal, "credit": 0},
    ]
    if tax > 0:
        entries.append({"account": "PPN Masukan (Input Tax)", "debit": tax, "credit": 0})
    return entries


async def _get_vendor_context(db: AsyncSession, company_id: UUID, vendor_name: Optional[str]) -> dict:
    if not vendor_name:
        return {}
    result = await db.execute(
        select(Vendor).where(Vendor.company_id == company_id, Vendor.name.ilike(f"%{vendor_name}%"))
    )
    vendor = result.scalar_one_or_none()
    if not vendor:
        return {}
    # Get existing invoice hashes for duplicate detection
    inv_result = await db.execute(
        select(Invoice.invoice_number, Invoice.total_amount).where(Invoice.vendor_id == vendor.id)
    )
    existing_hashes = set()
    for row in inv_result.fetchall():
        key = f"{row.invoice_number}:{vendor.id}:{float(row.total_amount):.2f}"
        existing_hashes.add(hashlib.sha256(key.encode()).hexdigest())
    return {
        "vendor_id": str(vendor.id),
        "vendor_avg_amount": float(vendor.total_spend / max(1, 1)),  # simplified
        "existing_hashes": existing_hashes,
    }


async def process_invoice(
    db: AsyncSession,
    company_id: UUID,
    user_id: UUID,
    file_bytes: bytes,
    filename: str,
    content_type: str,
) -> Invoice:
    """Full invoice processing pipeline."""

    # 1. Upload file to object storage
    file_url = await upload_file(file_bytes, filename, content_type)

    # 2. OCR
    raw_text = await extract_text(file_bytes, content_type)

    # 3. NLP extraction
    extracted = await extract(raw_text, use_llm=True)

    # 4. Vendor context for anomaly detection
    vendor_context = await _get_vendor_context(db, company_id, extracted.get("vendor_name"))

    # 5. Anomaly / fraud checks
    flags = run_rule_checks(extracted, vendor_context)
    anomaly_score = 0.0  # Would use ML model in production
    risk = assess_risk(flags, anomaly_score)

    # 6. Journal entries
    journal_entries = _generate_journal_entries(extracted)

    # 7. Resolve or create vendor
    vendor_id = vendor_context.get("vendor_id")

    # 8. Determine status
    is_duplicate = any(f["rule"] == "duplicate" for f in flags)
    status = InvoiceStatus.DUPLICATE if is_duplicate else InvoiceStatus.PROCESSING

    # 9. Persist invoice
    invoice = Invoice(
        company_id=company_id,
        vendor_id=UUID(vendor_id) if vendor_id else None,
        invoice_number=extracted.get("invoice_number") or f"UNKNOWN-{file_url[-8:]}",
        invoice_date=_parse_date(extracted.get("invoice_date")),
        due_date=_parse_date(extracted.get("due_date")),
        subtotal=Decimal(str(extracted.get("subtotal", 0))),
        tax_amount=Decimal(str(extracted.get("tax_amount", 0))),
        total_amount=Decimal(str(extracted.get("total_amount", 0))),
        currency=extracted.get("currency", "IDR"),
        status=status,
        file_url=file_url,
        ocr_raw_text=raw_text,
        extracted_data=extracted,
        line_items=extracted.get("line_items", []),
        journal_entries=journal_entries,
        anomaly_flags=flags,
        risk_level=RiskLevel(risk),
        uploaded_by=user_id,
    )
    db.add(invoice)
    await db.flush()

    # 10. Audit log
    audit = AuditLog(
        company_id=company_id,
        user_id=user_id,
        action="CREATE",
        resource_type="invoice",
        resource_id=invoice.id,
        new_values={"invoice_number": invoice.invoice_number, "total_amount": str(invoice.total_amount)},
    )
    db.add(audit)
    await db.flush()

    logger.info(f"Invoice {invoice.id} processed: {risk} risk, {len(flags)} flags")
    return invoice


def _parse_date(raw: Optional[str]) -> Optional[date]:
    if not raw:
        return None
    from dateutil import parser as dateparser
    try:
        return dateparser.parse(str(raw)).date()
    except Exception:
        return None
