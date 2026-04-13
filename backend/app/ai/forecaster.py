"""
Cashflow Forecasting Engine
Primary: Facebook Prophet (handles seasonality, holidays)
Fallback: ARIMA via statsmodels
"""
import logging
from datetime import date, timedelta
from decimal import Decimal
from typing import Optional

import pandas as pd
import numpy as np

logger = logging.getLogger(__name__)


def _build_dataframe(monthly_data: list[dict]) -> pd.DataFrame:
    """
    monthly_data: [{"period": "2024-01", "inflow": 100, "outflow": 80}]
    Returns DataFrame with columns: ds (date), y (net cashflow)
    """
    rows = []
    for item in monthly_data:
        period = item["period"]  # "YYYY-MM"
        ds = pd.Timestamp(f"{period}-01")
        net = float(item.get("inflow", 0)) - float(item.get("outflow", 0))
        rows.append({"ds": ds, "y": net, "inflow": float(item.get("inflow", 0)), "outflow": float(item.get("outflow", 0))})
    return pd.DataFrame(rows).sort_values("ds")


def _forecast_prophet(df: pd.DataFrame, periods: int) -> list[dict]:
    from prophet import Prophet
    model = Prophet(
        yearly_seasonality=True,
        weekly_seasonality=False,
        daily_seasonality=False,
        interval_width=0.80,
        changepoint_prior_scale=0.05,
    )
    model.fit(df[["ds", "y"]])
    future = model.make_future_dataframe(periods=periods, freq="MS")
    forecast = model.predict(future)
    future_rows = forecast[forecast["ds"] > df["ds"].max()].tail(periods)

    results = []
    for _, row in future_rows.iterrows():
        results.append({
            "period": row["ds"].strftime("%Y-%m"),
            "predicted_net": round(float(row["yhat"]), 2),
            "lower_bound": round(float(row["yhat_lower"]), 2),
            "upper_bound": round(float(row["yhat_upper"]), 2),
            "confidence": 0.80,
            "model": "prophet",
        })
    return results


def _forecast_arima(df: pd.DataFrame, periods: int) -> list[dict]:
    from statsmodels.tsa.arima.model import ARIMA
    series = df.set_index("ds")["y"]
    model = ARIMA(series, order=(2, 1, 2))
    fit = model.fit()
    forecast = fit.forecast(steps=periods)
    conf_int = fit.get_forecast(steps=periods).conf_int(alpha=0.20)

    results = []
    last_date = df["ds"].max()
    for i, (val, (lo, hi)) in enumerate(zip(forecast, conf_int.values)):
        period_date = last_date + pd.DateOffset(months=i + 1)
        results.append({
            "period": period_date.strftime("%Y-%m"),
            "predicted_net": round(float(val), 2),
            "lower_bound": round(float(lo), 2),
            "upper_bound": round(float(hi), 2),
            "confidence": 0.80,
            "model": "arima",
        })
    return results


def _estimate_inflow_outflow(df: pd.DataFrame, net_predictions: list[dict]) -> list[dict]:
    """Estimate inflow/outflow from historical ratio."""
    if df.empty:
        return net_predictions
    avg_inflow = df["inflow"].mean()
    avg_outflow = df["outflow"].mean()
    ratio = avg_inflow / (avg_inflow + avg_outflow) if (avg_inflow + avg_outflow) > 0 else 0.5

    for item in net_predictions:
        net = item["predicted_net"]
        # Preserve ratio while adjusting for predicted net
        total = avg_inflow + avg_outflow
        item["predicted_inflow"] = round(total * ratio, 2)
        item["predicted_outflow"] = round(total * (1 - ratio), 2)
    return net_predictions


async def forecast(monthly_data: list[dict], periods: int = 6) -> dict:
    """
    Main entry point.
    Returns: {forecasts: [...], warnings: [...], model_used: str}
    """
    if len(monthly_data) < 3:
        return {"forecasts": [], "warnings": ["Insufficient historical data (need ≥ 3 months)"], "model_used": None}

    df = _build_dataframe(monthly_data)
    periods = min(max(periods, 1), 12)

    try:
        predictions = _forecast_prophet(df, periods)
        model_used = "prophet"
    except Exception as e:
        logger.warning(f"Prophet failed: {e}, using ARIMA")
        try:
            predictions = _forecast_arima(df, periods)
            model_used = "arima"
        except Exception as e2:
            logger.error(f"ARIMA also failed: {e2}")
            return {"forecasts": [], "warnings": [str(e2)], "model_used": None}

    predictions = _estimate_inflow_outflow(df, predictions)

    # Generate warnings
    warnings = []
    running_balance = float(df["y"].sum())
    for p in predictions:
        running_balance += p["predicted_net"]
        if running_balance < 0:
            warnings.append(f"⚠️ Negative cashflow predicted in {p['period']} (balance: {running_balance:,.0f})")
        elif running_balance < float(df["y"].mean()) * 0.2:
            warnings.append(f"⚠️ Low cash warning in {p['period']}")

    return {
        "forecasts": predictions,
        "warnings": warnings,
        "model_used": model_used,
        "periods_forecasted": len(predictions),
    }
