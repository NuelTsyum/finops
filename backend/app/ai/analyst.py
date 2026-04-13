"""
AI Financial Analyst
Natural language → SQL → Results → LLM narrative
Uses RAG pattern: user question + schema context + live data
"""
import json
import logging
import re
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text

from app.core.config import settings

logger = logging.getLogger(__name__)

# ── Schema context for LLM ────────────────────────────────────────────────────
DB_SCHEMA_CONTEXT = """
Database tables (PostgreSQL):
- transactions(id, company_id, type[INCOME/EXPENSE/TRANSFER], category, amount, transaction_date, description, department_id, vendor_id)
- invoices(id, company_id, vendor_id, invoice_number, invoice_date, total_amount, status, risk_level)
- budgets(id, company_id, department_id, category, period_start, period_end, planned_amount, actual_amount)
- vendors(id, company_id, name, total_spend, avg_delay_days, reliability_score)
- departments(id, company_id, name)
- cashflow_forecasts(id, company_id, period_start, predicted_inflow, predicted_outflow, predicted_balance)
- tax_records(id, company_id, tax_type, period_start, taxable_amount, tax_amount, status)

All queries MUST include WHERE company_id = '{company_id}' for security.
Use SUM, AVG, COUNT, GROUP BY for aggregations.
Return only SELECT statements. Never use INSERT, UPDATE, DELETE, DROP.
"""

SAFE_SQL_PATTERN = re.compile(r"^\s*SELECT\b", re.IGNORECASE)


def _sanitize_sql(sql: str, company_id: str) -> Optional[str]:
    """Ensure SQL is read-only and scoped to company."""
    sql = sql.strip().rstrip(";")
    if not SAFE_SQL_PATTERN.match(sql):
        return None
    # Inject company_id if missing
    if "company_id" not in sql.lower():
        sql = sql + f" WHERE company_id = '{company_id}'"
    return sql


async def _generate_sql(question: str, company_id: str) -> Optional[str]:
    """Use LLM to convert natural language question to SQL."""
    if not settings.OPENAI_API_KEY:
        return None

    from openai import AsyncOpenAI
    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    prompt = f"""{DB_SCHEMA_CONTEXT}

Company ID: {company_id}

User question: "{question}"

Generate a single PostgreSQL SELECT query to answer this question.
Always include WHERE company_id = '{company_id}'.
Return ONLY the SQL query, no explanation, no markdown."""

    try:
        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=512,
            temperature=0,
        )
        raw_sql = response.choices[0].message.content.strip()
        raw_sql = re.sub(r"^```(?:sql)?\n?", "", raw_sql)
        raw_sql = re.sub(r"\n?```$", "", raw_sql)
        return raw_sql
    except Exception as e:
        logger.error(f"SQL generation failed: {e}")
        return None


async def _execute_sql(db: AsyncSession, sql: str) -> list[dict]:
    """Execute read-only SQL and return results as list of dicts."""
    try:
        result = await db.execute(text(sql))
        rows = result.fetchall()
        columns = result.keys()
        return [dict(zip(columns, row)) for row in rows]
    except Exception as e:
        logger.error(f"SQL execution failed: {e}")
        return []


async def _generate_narrative(question: str, sql: str, data: list[dict]) -> str:
    """Convert raw query results into a human-readable financial insight."""
    if not settings.OPENAI_API_KEY:
        return f"Query returned {len(data)} records. Data: {json.dumps(data[:5], default=str)}"

    from openai import AsyncOpenAI
    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    data_str = json.dumps(data[:20], default=str, ensure_ascii=False)
    prompt = f"""You are an expert financial analyst for an Indonesian company.

User asked: "{question}"
SQL executed: {sql}
Query results: {data_str}

Provide a clear, actionable financial insight in the same language as the question.
Be specific with numbers. Suggest 1-2 concrete actions if relevant.
Keep response under 200 words."""

    try:
        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=settings.OPENAI_MAX_TOKENS,
            temperature=0.3,
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        logger.error(f"Narrative generation failed: {e}")
        return f"Data retrieved: {json.dumps(data[:5], default=str)}"


async def answer(question: str, company_id: str, db: AsyncSession) -> dict:
    """
    Main entry point for AI analyst.
    Returns: {answer, sql, data, error}
    """
    sql = await _generate_sql(question, company_id)
    if not sql:
        return {
            "answer": "Maaf, saya tidak dapat memproses pertanyaan ini. Pastikan OpenAI API key sudah dikonfigurasi.",
            "sql": None,
            "data": [],
            "error": "SQL generation unavailable",
        }

    safe_sql = _sanitize_sql(sql, company_id)
    if not safe_sql:
        return {
            "answer": "Pertanyaan ini tidak dapat diproses karena alasan keamanan.",
            "sql": sql,
            "data": [],
            "error": "Unsafe SQL rejected",
        }

    data = await _execute_sql(db, safe_sql)
    narrative = await _generate_narrative(question, safe_sql, data)

    return {
        "answer": narrative,
        "sql": safe_sql,
        "data": data,
        "error": None,
    }
