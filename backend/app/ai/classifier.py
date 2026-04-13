"""
Transaction Classifier
Rule-based fast path → ML model for ambiguous cases.
Categories align with standard Indonesian SME chart of accounts.
"""
import re
import pickle
import logging
from pathlib import Path
from typing import Optional

logger = logging.getLogger(__name__)

MODEL_PATH = Path(__file__).parent / "models" / "classifier.pkl"

# ── Rule-based keyword map ────────────────────────────────────────────────────
CATEGORY_RULES: dict[str, list[str]] = {
    "Payroll": ["gaji", "salary", "thr", "bonus", "upah", "payroll"],
    "Utilities": ["listrik", "pln", "air", "pdam", "internet", "telkom", "wifi"],
    "Rent": ["sewa", "rent", "gedung", "kantor", "office"],
    "Marketing": ["iklan", "ads", "marketing", "promosi", "google", "meta", "facebook"],
    "Travel": ["tiket", "hotel", "perjalanan", "travel", "bensin", "bbm", "toll"],
    "Software": ["software", "saas", "subscription", "aws", "gcp", "azure", "license"],
    "Office Supplies": ["atk", "alat tulis", "kertas", "tinta", "printer"],
    "Professional Services": ["konsultan", "lawyer", "notaris", "audit", "akuntan"],
    "Tax": ["pajak", "ppn", "pph", "tax", "bpjs"],
    "Raw Materials": ["bahan baku", "material", "raw material", "bahan"],
    "Revenue": ["penjualan", "sales", "pendapatan", "revenue", "invoice", "pembayaran masuk"],
    "Other Income": ["bunga", "interest", "dividen", "dividend"],
}


def classify_by_rules(description: str) -> Optional[str]:
    desc_lower = description.lower()
    for category, keywords in CATEGORY_RULES.items():
        if any(kw in desc_lower for kw in keywords):
            return category
    return None


def classify_by_model(description: str) -> tuple[str, float]:
    """Returns (category, confidence). Falls back to 'Uncategorized'."""
    if not MODEL_PATH.exists():
        return "Uncategorized", 0.0
    try:
        with open(MODEL_PATH, "rb") as f:
            model = pickle.load(f)
        proba = model.predict_proba([description])[0]
        idx = proba.argmax()
        return model.classes_[idx], float(proba[idx])
    except Exception as e:
        logger.warning(f"ML classifier error: {e}")
        return "Uncategorized", 0.0


def classify(description: str, vendor_name: str = "") -> dict:
    """
    Returns: {category, subcategory, confidence, method}
    """
    combined = f"{description} {vendor_name}".strip()

    # Fast path: rules
    rule_category = classify_by_rules(combined)
    if rule_category:
        return {"category": rule_category, "subcategory": None, "confidence": 1.0, "method": "rules"}

    # ML path
    ml_category, confidence = classify_by_model(combined)
    return {"category": ml_category, "subcategory": None, "confidence": confidence, "method": "ml"}


def train_classifier(training_data: list[dict]) -> None:
    """
    Train and persist the classifier.
    training_data: [{"description": str, "category": str}]
    """
    from sklearn.pipeline import Pipeline
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression

    X = [d["description"] for d in training_data]
    y = [d["category"] for d in training_data]

    pipeline = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2), max_features=5000)),
        ("clf", LogisticRegression(max_iter=500, C=1.0)),
    ])
    pipeline.fit(X, y)

    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(MODEL_PATH, "wb") as f:
        pickle.dump(pipeline, f)
    logger.info(f"Classifier trained on {len(X)} samples, saved to {MODEL_PATH}")
