"""
Anomaly & Fraud Detection Engine
Rule-based checks (fast) + Isolation Forest (statistical outliers)
"""
import logging
import hashlib
from decimal import Decimal
from typing import Optional

import numpy as np

logger = logging.getLogger(__name__)

# ── Rule-based checks ─────────────────────────────────────────────────────────

def check_duplicate(invoice_number: str, vendor_id: str, amount: float, existing_hashes: set[str]) -> bool:
    """Detect exact duplicate invoices."""
    key = f"{invoice_number}:{vendor_id}:{amount:.2f}"
    h = hashlib.sha256(key.encode()).hexdigest()
    return h in existing_hashes


def check_round_number(amount: float) -> bool:
    """Round numbers (e.g. 10,000,000 exactly) are suspicious."""
    return amount > 0 and amount % 1_000_000 == 0


def check_amount_spike(amount: float, vendor_avg: float, threshold: float = 3.0) -> bool:
    """Flag if amount is >3x vendor historical average."""
    if vendor_avg <= 0:
        return False
    return amount > vendor_avg * threshold


def check_weekend_submission(invoice_date: str) -> bool:
    """Invoices dated on weekends may be suspicious."""
    from datetime import datetime
    try:
        d = datetime.strptime(invoice_date[:10], "%Y-%m-%d")
        return d.weekday() >= 5  # Saturday=5, Sunday=6
    except Exception:
        return False


def run_rule_checks(invoice_data: dict, context: dict = {}) -> list[dict]:
    """
    Returns list of flag dicts: [{rule, severity, message}]
    context: {vendor_avg_amount, existing_hashes}
    """
    flags = []

    amount = float(invoice_data.get("total_amount", 0))
    vendor_avg = float(context.get("vendor_avg_amount", 0))
    existing_hashes = context.get("existing_hashes", set())

    if check_round_number(amount):
        flags.append({"rule": "round_number", "severity": "LOW", "message": f"Suspiciously round amount: {amount:,.0f}"})

    if vendor_avg and check_amount_spike(amount, vendor_avg):
        flags.append({"rule": "amount_spike", "severity": "HIGH",
                      "message": f"Amount {amount:,.0f} is >3x vendor average {vendor_avg:,.0f}"})

    inv_no = invoice_data.get("invoice_number", "")
    vendor_id = str(context.get("vendor_id", ""))
    if check_duplicate(inv_no, vendor_id, amount, existing_hashes):
        flags.append({"rule": "duplicate", "severity": "CRITICAL", "message": f"Duplicate invoice detected: {inv_no}"})

    inv_date = invoice_data.get("invoice_date", "")
    if inv_date and check_weekend_submission(str(inv_date)):
        flags.append({"rule": "weekend_date", "severity": "LOW", "message": "Invoice dated on weekend"})

    return flags


# ── Isolation Forest ──────────────────────────────────────────────────────────

def train_anomaly_model(transaction_features: list[list[float]]):
    """Train Isolation Forest on historical transaction features."""
    from sklearn.ensemble import IsolationForest
    X = np.array(transaction_features)
    model = IsolationForest(contamination=0.05, random_state=42, n_estimators=100)
    model.fit(X)
    return model


def score_transaction(model, features: list[float]) -> tuple[float, bool]:
    """
    Returns (anomaly_score 0-1, is_anomaly).
    score closer to 1 = more anomalous.
    """
    if model is None:
        return 0.0, False
    X = np.array([features])
    raw_score = model.decision_function(X)[0]  # negative = anomalous
    # Normalize to 0-1 (higher = more anomalous)
    normalized = 1 - (raw_score - (-0.5)) / (0.5 - (-0.5))
    normalized = float(np.clip(normalized, 0, 1))
    is_anomaly = model.predict(X)[0] == -1
    return normalized, is_anomaly


def extract_features(transaction: dict) -> list[float]:
    """Convert transaction dict to feature vector for Isolation Forest."""
    from datetime import datetime
    amount = float(transaction.get("amount", 0))
    day_of_week = 0
    try:
        d = datetime.strptime(str(transaction.get("transaction_date", ""))[:10], "%Y-%m-%d")
        day_of_week = d.weekday()
    except Exception:
        pass
    is_round = 1.0 if check_round_number(amount) else 0.0
    return [amount, day_of_week, is_round]


def assess_risk(flags: list[dict], anomaly_score: float) -> str:
    """Determine overall risk level from flags + ML score."""
    if any(f["severity"] == "CRITICAL" for f in flags):
        return "CRITICAL"
    if any(f["severity"] == "HIGH" for f in flags) or anomaly_score > 0.8:
        return "HIGH"
    if any(f["severity"] == "MEDIUM" for f in flags) or anomaly_score > 0.6:
        return "MEDIUM"
    return "LOW"
