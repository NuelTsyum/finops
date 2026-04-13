"""
Indonesian Tax Automation Engine
Supports: PPN (VAT), PPh 21 (employee income), PPh 23 (services/royalties)
"""
from datetime import date, timedelta
from decimal import Decimal, ROUND_HALF_UP
from typing import Optional


# ── Tax rates (Indonesia 2024) ────────────────────────────────────────────────
TAX_RATES = {
    "PPN": Decimal("0.11"),       # VAT 11%
    "PPh21": Decimal("0.05"),     # Simplified flat rate (actual uses progressive brackets)
    "PPh23": Decimal("0.02"),     # Services 2%
    "PPh23_royalty": Decimal("0.15"),
    "PPh4_2": Decimal("0.025"),   # Final tax on rental
}

PPH21_BRACKETS = [
    (Decimal("60_000_000"), Decimal("0.05")),
    (Decimal("250_000_000"), Decimal("0.15")),
    (Decimal("500_000_000"), Decimal("0.25")),
    (Decimal("5_000_000_000"), Decimal("0.30")),
    (None, Decimal("0.35")),
]

PTKP_ANNUAL = Decimal("54_000_000")  # Basic PTKP TK/0


def calculate_ppn(taxable_amount: Decimal) -> dict:
    tax = (taxable_amount * TAX_RATES["PPN"]).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    return {
        "tax_type": "PPN",
        "taxable_amount": float(taxable_amount),
        "tax_rate": float(TAX_RATES["PPN"]),
        "tax_amount": float(tax),
        "total_with_tax": float(taxable_amount + tax),
    }


def calculate_pph21_annual(gross_annual: Decimal, ptkp: Decimal = PTKP_ANNUAL) -> dict:
    """Progressive PPh 21 calculation."""
    pkp = max(gross_annual - ptkp, Decimal("0"))
    tax = Decimal("0")
    remaining = pkp
    for limit, rate in PPH21_BRACKETS:
        if remaining <= 0:
            break
        if limit is None:
            taxable_slice = remaining
        else:
            taxable_slice = min(remaining, limit)
        tax += taxable_slice * rate
        remaining -= taxable_slice
        if limit and pkp <= limit:
            break

    return {
        "tax_type": "PPh21",
        "gross_annual": float(gross_annual),
        "ptkp": float(ptkp),
        "pkp": float(pkp),
        "tax_amount_annual": float(tax.quantize(Decimal("1"), rounding=ROUND_HALF_UP)),
        "tax_amount_monthly": float((tax / 12).quantize(Decimal("1"), rounding=ROUND_HALF_UP)),
    }


def calculate_pph23(service_amount: Decimal, is_royalty: bool = False) -> dict:
    rate_key = "PPh23_royalty" if is_royalty else "PPh23"
    rate = TAX_RATES[rate_key]
    tax = (service_amount * rate).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    return {
        "tax_type": "PPh23",
        "taxable_amount": float(service_amount),
        "tax_rate": float(rate),
        "tax_amount": float(tax),
        "net_payment": float(service_amount - tax),
    }


def get_tax_due_date(tax_type: str, period_end: date) -> date:
    """Return filing/payment due date for each tax type."""
    if tax_type == "PPN":
        # End of following month
        next_month = period_end.replace(day=1) + timedelta(days=32)
        return next_month.replace(day=1) - timedelta(days=1)
    elif tax_type in ("PPh21", "PPh23"):
        # 10th of following month
        next_month = period_end.replace(day=1) + timedelta(days=32)
        return next_month.replace(day=10)
    return period_end + timedelta(days=30)


def generate_tax_summary(transactions: list[dict], period_start: date, period_end: date) -> list[dict]:
    """
    Generate tax obligations from a list of transactions.
    transactions: [{type, category, amount, vendor_id}]
    """
    ppn_base = Decimal("0")
    pph23_base = Decimal("0")
    summaries = []

    for t in transactions:
        amount = Decimal(str(t.get("amount", 0)))
        category = str(t.get("category", "")).lower()
        t_type = str(t.get("type", ""))

        if t_type == "EXPENSE":
            ppn_base += amount
            if any(kw in category for kw in ["konsultan", "professional", "jasa", "service"]):
                pph23_base += amount

    if ppn_base > 0:
        ppn = calculate_ppn(ppn_base)
        ppn["period_start"] = str(period_start)
        ppn["period_end"] = str(period_end)
        ppn["due_date"] = str(get_tax_due_date("PPN", period_end))
        summaries.append(ppn)

    if pph23_base > 0:
        pph23 = calculate_pph23(pph23_base)
        pph23["period_start"] = str(period_start)
        pph23["period_end"] = str(period_end)
        pph23["due_date"] = str(get_tax_due_date("PPh23", period_end))
        summaries.append(pph23)

    return summaries
