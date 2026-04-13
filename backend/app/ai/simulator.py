"""
Scenario Simulation Engine
Models financial impact of business decisions on P&L, cashflow, and runway.
"""
from decimal import Decimal
from typing import Optional


def _months_runway(current_balance: float, monthly_burn: float) -> Optional[float]:
    if monthly_burn <= 0:
        return None
    return round(current_balance / monthly_burn, 1)


def simulate(assumptions: dict, baseline: dict) -> dict:
    """
    assumptions: {
        hire_count, avg_salary, marketing_increase_pct,
        revenue_growth_pct, capex, opex_change,
        price_increase_pct, churn_rate_pct
    }
    baseline: {
        monthly_revenue, monthly_expenses, current_cash_balance,
        headcount, monthly_burn
    }
    Returns: {
        new_monthly_revenue, new_monthly_expenses, new_monthly_profit,
        new_monthly_burn, runway_months, profit_impact, cashflow_impact,
        roi_months, warnings
    }
    """
    rev = float(baseline.get("monthly_revenue", 0))
    exp = float(baseline.get("monthly_expenses", 0))
    cash = float(baseline.get("current_cash_balance", 0))
    burn = float(baseline.get("monthly_burn", max(exp - rev, 0)))

    # Revenue adjustments
    rev_growth = float(assumptions.get("revenue_growth_pct", 0)) / 100
    price_increase = float(assumptions.get("price_increase_pct", 0)) / 100
    churn = float(assumptions.get("churn_rate_pct", 0)) / 100
    new_rev = rev * (1 + rev_growth + price_increase - churn)

    # Expense adjustments
    hire_count = int(assumptions.get("hire_count", 0))
    avg_salary = float(assumptions.get("avg_salary", 0))
    marketing_increase = float(assumptions.get("marketing_increase_pct", 0)) / 100
    opex_change = float(assumptions.get("opex_change", 0))
    capex = float(assumptions.get("capex", 0))

    payroll_addition = hire_count * avg_salary
    marketing_addition = exp * marketing_increase
    new_exp = exp + payroll_addition + marketing_addition + opex_change + (capex / 12)

    new_profit = new_rev - new_exp
    new_burn = max(new_exp - new_rev, 0)
    profit_impact = new_profit - (rev - exp)
    cashflow_impact = new_rev - new_exp - (rev - exp)

    new_runway = _months_runway(cash, new_burn)
    old_runway = _months_runway(cash, burn)

    # ROI: months until additional investment pays back
    total_investment = payroll_addition * 12 + marketing_addition * 12 + capex
    roi_months = None
    if profit_impact > 0 and total_investment > 0:
        roi_months = round(total_investment / profit_impact, 1)

    warnings = []
    if new_burn > burn * 1.5:
        warnings.append("⚠️ Monthly burn rate increases by >50%")
    if new_runway and new_runway < 6:
        warnings.append(f"⚠️ Runway drops to {new_runway} months — consider fundraising")
    if new_profit < 0:
        warnings.append("⚠️ Scenario results in monthly loss")
    if roi_months and roi_months > 24:
        warnings.append(f"⚠️ ROI takes {roi_months} months — high risk investment")

    return {
        "baseline": {
            "monthly_revenue": round(rev, 2),
            "monthly_expenses": round(exp, 2),
            "monthly_profit": round(rev - exp, 2),
            "runway_months": old_runway,
        },
        "projected": {
            "monthly_revenue": round(new_rev, 2),
            "monthly_expenses": round(new_exp, 2),
            "monthly_profit": round(new_profit, 2),
            "monthly_burn": round(new_burn, 2),
            "runway_months": new_runway,
        },
        "impact": {
            "profit_impact": round(profit_impact, 2),
            "cashflow_impact": round(cashflow_impact, 2),
            "roi_months": roi_months,
            "payroll_addition": round(payroll_addition, 2),
            "marketing_addition": round(marketing_addition, 2),
        },
        "warnings": warnings,
    }
