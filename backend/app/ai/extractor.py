"""
Invoice NLP Extractor
Stage 1: Regex + heuristic extraction (fast, free)
Stage 2: LLM fallback for ambiguous/complex invoices
"""
import json
import re
import logging
from datetime import date
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)

# ── Regex patterns ────────────────────────────────────────────────────────────

_DATE_PATTERNS = [
    r"(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})",
    r"(\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2})",
    r"(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4})",
]

_AMOUNT_PATTERN = r"(?:Rp\.?\s*|IDR\s*)?(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?)"
_INVOICE_NO_PATTERN = r"(?:Invoice|Inv|No\.?|Nomor)\s*[:#]?\s*([A-Z0-9\-\/]+)"
_VENDOR_PATTERN = r"(?:From|Dari|Vendor|Supplier|PT\.?|CV\.?)\s*[:\-]?\s*(.+)"
_TAX_PATTERN = r"(?:PPN|VAT|Tax)\s*(?:\d+%?)?\s*[:\-]?\s*" + _AMOUNT_PATTERN
_TOTAL_PATTERN = r"(?:Total|Grand Total|Jumlah)\s*[:\-]?\s*" + _AMOUNT_PATTERN
_DUE_DATE_PATTERN = r"(?:Due|Jatuh Tempo|Payment Due)\s*[:\-]?\s*(.+)"


def _parse_amount(raw: str) -> float:
    """Normalize Indonesian/international number formats to float."""
    if not raw:
        return 0.0
    cleaned = raw.replace("Rp", "").replace("IDR", "").strip()
    # Handle 1.000.000,00 (Indonesian) and 1,000,000.00 (US)
    if "," in cleaned and "." in cleaned:
        if cleaned.rfind(",") > cleaned.rfind("."):
            cleaned = cleaned.replace(".", "").replace(",", ".")
        else:
            cleaned = cleaned.replace(",", "")
    elif "," in cleaned:
        cleaned = cleaned.replace(",", ".")
    try:
        return float(re.sub(r"[^\d.]", "", cleaned))
    except ValueError:
        return 0.0


def _find_dates(text: str) -> list[str]:
    found = []
    for pattern in _DATE_PATTERNS:
        found.extend(re.findall(pattern, text, re.IGNORECASE))
    return found


def _extract_line_items(text: str) -> list[dict]:
    """Heuristic: lines with qty × price pattern."""
    items = []
    pattern = r"(.+?)\s+(\d+)\s+[xX×]\s+" + _AMOUNT_PATTERN + r"\s+" + _AMOUNT_PATTERN
    for match in re.finditer(pattern, text):
        items.append({
            "description": match.group(1).strip(),
            "qty": int(match.group(2)),
            "unit_price": _parse_amount(match.group(3)),
            "amount": _parse_amount(match.group(4)),
        })
    return items


def extract_invoice_data(raw_text: str) -> dict:
    """Stage 1: regex-based extraction."""
    result = {
        "vendor_name": None,
        "invoice_number": None,
        "invoice_date": None,
        "due_date": None,
        "subtotal": 0.0,
        "tax_amount": 0.0,
        "total_amount": 0.0,
        "currency": "IDR",
        "line_items": [],
        "raw_text": raw_text,
        "extraction_method": "regex",
    }

    inv_match = re.search(_INVOICE_NO_PATTERN, raw_text, re.IGNORECASE)
    if inv_match:
        result["invoice_number"] = inv_match.group(1).strip()

    vendor_match = re.search(_VENDOR_PATTERN, raw_text, re.IGNORECASE | re.MULTILINE)
    if vendor_match:
        result["vendor_name"] = vendor_match.group(1).strip()[:255]

    dates = _find_dates(raw_text)
    if dates:
        result["invoice_date"] = dates[0]
    if len(dates) > 1:
        result["due_date"] = dates[1]

    tax_match = re.search(_TAX_PATTERN, raw_text, re.IGNORECASE)
    if tax_match:
        result["tax_amount"] = _parse_amount(tax_match.group(1))

    total_match = re.search(_TOTAL_PATTERN, raw_text, re.IGNORECASE)
    if total_match:
        result["total_amount"] = _parse_amount(total_match.group(1))
        result["subtotal"] = result["total_amount"] - result["tax_amount"]

    result["line_items"] = _extract_line_items(raw_text)
    return result


async def extract_with_llm(raw_text: str) -> dict:
    """Stage 2: LLM extraction for complex invoices."""
    if not settings.OPENAI_API_KEY:
        return extract_invoice_data(raw_text)

    from openai import AsyncOpenAI
    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    prompt = f"""Extract invoice data from this OCR text and return ONLY valid JSON.
Required fields: vendor_name, invoice_number, invoice_date (YYYY-MM-DD), due_date (YYYY-MM-DD),
subtotal (number), tax_amount (number), total_amount (number), currency (3-letter code),
line_items (array of {{description, qty, unit_price, amount}}).

OCR Text:
{raw_text[:3000]}

Return only the JSON object, no explanation."""

    try:
        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=1024,
            temperature=0,
        )
        content = response.choices[0].message.content.strip()
        # Strip markdown code fences if present
        content = re.sub(r"^```(?:json)?\n?", "", content)
        content = re.sub(r"\n?```$", "", content)
        data = json.loads(content)
        data["extraction_method"] = "llm"
        data["raw_text"] = raw_text
        return data
    except Exception as e:
        logger.warning(f"LLM extraction failed: {e}, falling back to regex")
        return extract_invoice_data(raw_text)


async def extract(raw_text: str, use_llm: bool = True) -> dict:
    """Main extraction pipeline: try regex, upgrade to LLM if fields missing."""
    data = extract_invoice_data(raw_text)
    missing_critical = not data["invoice_number"] or not data["total_amount"]
    if missing_critical and use_llm:
        data = await extract_with_llm(raw_text)
    return data
