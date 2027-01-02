
import json
import sqlite3
from datetime import date, datetime

import pandas as pd
from fastapi import APIRouter, HTTPException, Query

from backend.calculator import connect_database


router = APIRouter(
    prefix="/credit-assessment",
    tags=["Credit Assessment"]
)


WEIGHTS = {
    "revenue_consistency": 20,
    "expense_ratio": 20,
    "cash_flow_stability": 20,
    "payment_history": 15,
    "outstanding_receivables": 15,
    "liquidity": 10
}


# --------------------------------------------------
# HISTORY TABLE
# --------------------------------------------------

def ensure_history_table(connection):
    connection.execute("""
        CREATE TABLE IF NOT EXISTS credit_assessment_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            assessment_date TEXT NOT NULL,
            score REAL,
            rating TEXT NOT NULL,
            report TEXT NOT NULL,
            created_at TEXT
        )
    """)

    columns = [
        row[1]
        for row in connection.execute(
            "PRAGMA table_info(credit_assessment_history)"
        ).fetchall()
    ]

    if "created_at" not in columns:
        connection.execute("""
            ALTER TABLE credit_assessment_history
            ADD COLUMN created_at TEXT
        """)

    connection.commit()


# --------------------------------------------------
# TRANSACTION DATA
# --------------------------------------------------

def get_real_transactions(connection):
    df = pd.read_sql_query(
        """
        SELECT date, category, type, amount, description, status
        FROM transactions
        """,
        connection
    )

    if df.empty:
        return df

    df["description"] = df["description"].fillna("")

    df["status"] = (
        df["status"].fillna("").astype(str).str.strip().str.lower()
    )

    df["type"] = (
        df["type"].fillna("").astype(str).str.strip().str.lower()
    )

    # Exclude demo transactions
    df = df[
        ~df["description"].str.lower().str.startswith(
            "cashguard demo", na=False
        )
    ].copy()

    # Only completed transactions
    df = df[
        (
            (df["type"] == "income") &
            (df["status"] == "received")
        ) |
        (
            (df["type"] == "expense") &
            (df["status"] == "paid")
        )
    ].copy()

    df["amount"] = pd.to_numeric(
        df["amount"], errors="coerce"
    )

    df["date"] = pd.to_datetime(
        df["date"],
        dayfirst=True,
        errors="coerce"
    )

    df = df.dropna(subset=["date", "amount"])
    df = df[df["amount"] > 0]

    return df.sort_values("date")


def get_payment_records(connection):
    table = connection.execute("""
        SELECT name FROM sqlite_master
        WHERE type = 'table' AND name = 'payments'
    """).fetchone()

    if not table:
        return []

    try:
        return connection.execute("""
            SELECT type, amount, due_date, status,
                   completed_date, is_demo
            FROM payments
            WHERE COALESCE(is_demo, 0) = 0
        """).fetchall()

    except sqlite3.Error:
        return []


# --------------------------------------------------
# INDICATOR HELPER
# --------------------------------------------------

def indicator(
    name,
    score,
    weight,
    explanation,
    details=None,
    data_quality=None
):
    return {
        "name": name,
        "score": score,
        "weight": weight,
        "status": (
            "Insufficient Data"
            if score is None
            else "Evaluated"
        ),
        "explanation": explanation,
        "details": details or {},
        "data_quality": data_quality or {
            "ready": score is not None,
            "message": explanation,
            "available_data": None,
            "required_data": None
        }
    }


# --------------------------------------------------
# 1. REVENUE CONSISTENCY
# --------------------------------------------------

def revenue_consistency_score(df):
    income = df[df["type"] == "income"].copy()

    if income.empty:
        return (
            None,
            "No completed revenue records available.",
            {},
            {
                "ready": False,
                "message": "Add completed and received business income records.",
                "available_data": "0 revenue records",
                "required_data": "At least 3 months of revenue history"
            }
        )

    monthly = (
        income.groupby(
            income["date"].dt.to_period("M")
        )["amount"]
        .sum()
        .tail(6)
    )

    if len(monthly) < 3:
        return (
            None,
            "At least 3 months of revenue history are required.",
            {"months_available": len(monthly)},
            {
                "ready": False,
                "message": (
                    f"Only {len(monthly)} month(s) of revenue data "
                    "available. Add more completed income records."
                ),
                "available_data": f"{len(monthly)} months",
                "required_data": "3 months minimum"
            }
        )

    average = monthly.mean()

    if average <= 0:
        return (
            None,
            "Revenue average is unavailable.",
            {},
            {
                "ready": False,
                "message": "A positive average monthly revenue is required.",
                "available_data": "No positive average revenue",
                "required_data": "Positive revenue across available months"
            }
        )

    variation = float(monthly.std(ddof=0) / average * 100)

    if variation <= 15:
        score = 100
    elif variation <= 30:
        score = 80
    elif variation <= 50:
        score = 60
    elif variation <= 75:
        score = 35
    else:
        score = 15

    return (
        score,
        "Score is based on variation in monthly revenue.",
        {
            "months_analysed": len(monthly),
            "monthly_revenue": {
                str(k): round(float(v), 2)
                for k, v in monthly.items()
            },
            "variation_percent": round(variation, 2)
        },
        {
            "ready": True,
            "message": "Sufficient revenue history is available.",
            "available_data": f"{len(monthly)} months",
            "required_data": "3 months minimum"
        }
    )


# --------------------------------------------------
# 2. EXPENSE RATIO
# --------------------------------------------------

def expense_ratio_score(df):
    income = float(
        df.loc[df["type"] == "income", "amount"].sum()
    )

    expenses = float(
        df.loc[df["type"] == "expense", "amount"].sum()
    )

    if income <= 0:
        return (
            None,
            "Completed revenue is required to calculate the expense ratio.",
            {},
            {
                "ready": False,
                "message": "Add completed and received income records.",
                "available_data": "No completed revenue",
                "required_data": "Positive completed revenue"
            }
        )

    ratio = expenses / income * 100

    if ratio <= 50:
        score = 100
    elif ratio <= 65:
        score = 80
    elif ratio <= 80:
        score = 60
    elif ratio <= 100:
        score = 35
    else:
        score = 10

    return (
        score,
        "Lower expense-to-revenue ratios receive higher scores.",
        {
            "total_revenue": round(income, 2),
            "total_expenses": round(expenses, 2),
            "expense_ratio_percent": round(ratio, 2)
        },
        {
            "ready": True,
            "message": "Revenue and expense data are available.",
            "available_data": "Completed income and expense totals",
            "required_data": "Positive completed revenue"
        }
    )


# --------------------------------------------------
# 3. CASH FLOW STABILITY
# --------------------------------------------------

def cash_flow_stability_score(df):
    if df.empty:
        return (
            None,
            "No completed cash-flow records available.",
            {},
            {
                "ready": False,
                "message": "Add completed income and paid expense transactions.",
                "available_data": "0 completed transaction records",
                "required_data": "At least 3 months of cash-flow history"
            }
        )

    monthly = df.pivot_table(
        index=df["date"].dt.to_period("M"),
        columns="type",
        values="amount",
        aggfunc="sum",
        fill_value=0
    )

    if len(monthly) < 3:
        return (
            None,
            "At least 3 months of cash-flow history are required.",
            {"months_available": len(monthly)},
            {
                "ready": False,
                "message": (
                    f"Only {len(monthly)} month(s) of cash-flow "
                    "data available."
                ),
                "available_data": f"{len(monthly)} months",
                "required_data": "3 months minimum"
            }
        )

    for column in ["income", "expense"]:
        if column not in monthly.columns:
            monthly[column] = 0

    monthly["net"] = monthly["income"] - monthly["expense"]

    positive_months = int((monthly["net"] > 0).sum())
    positive_ratio = positive_months / len(monthly) * 100

    score = round(positive_ratio)

    return (
        score,
        "Score reflects the proportion of months with positive net cash flow.",
        {
            "months_analysed": len(monthly),
            "positive_months": positive_months,
            "monthly_net_cash_flow": {
                str(k): round(float(v), 2)
                for k, v in monthly["net"].items()
            }
        },
        {
            "ready": True,
            "message": "Sufficient monthly cash-flow history is available.",
            "available_data": f"{len(monthly)} months",
            "required_data": "3 months minimum"
        }
    )


# --------------------------------------------------
# 4. PAYMENT HISTORY
# --------------------------------------------------

def payment_history_score(payments):
    completed = []

    for row in payments:
        payment_type, amount, due_date, status, completed_date, is_demo = row

        if str(status).strip().lower() not in ["paid", "received"]:
            continue

        if not completed_date or not due_date:
            continue

        due = pd.to_datetime(due_date, errors="coerce")
        paid = pd.to_datetime(completed_date, errors="coerce")

        if pd.isna(due) or pd.isna(paid):
            continue

        completed.append({
            "on_time": paid.date() <= due.date()
        })

    if not completed:
        return (
            None,
            "No completed payment records with valid due and completion dates.",
            {},
            {
                "ready": False,
                "message": (
                    "Add completed payments with valid due dates "
                    "and completion dates."
                ),
                "available_data": "0 valid completed payment records",
                "required_data": "At least 1 valid completed payment record"
            }
        )

    on_time = sum(
        1 for item in completed if item["on_time"]
    )

    percentage = on_time / len(completed) * 100

    return (
        round(percentage),
        "Score is based on completed payments made on or before their due dates.",
        {
            "completed_payments": len(completed),
            "on_time_payments": on_time,
            "late_payments": len(completed) - on_time,
            "on_time_percentage": round(percentage, 2)
        },
        {
            "ready": True,
            "message": "Valid completed payment records are available.",
            "available_data": f"{len(completed)} completed payments",
            "required_data": "At least 1 valid completed payment"
        }
    )


# --------------------------------------------------
# 5. OUTSTANDING RECEIVABLES
# --------------------------------------------------

def receivables_score(payments, df):
    if not payments:
        return (
            None,
            "Payment records are required to evaluate outstanding receivables.",
            {},
            {
                "ready": False,
                "message": "Add real customer and supplier payment records.",
                "available_data": "No payment records",
                "required_data": "Payment records and completed revenue history"
            }
        )

    pending_receivables = sum(
        float(row[1] or 0)
        for row in payments
        if str(row[0]).strip().lower() == "customer"
        and str(row[3]).strip().lower() == "pending"
    )

    income = df[df["type"] == "income"]

    if income.empty:
        return (
            None,
            "Completed revenue history is required to evaluate receivables.",
            {
                "pending_receivables": round(pending_receivables, 2)
            },
            {
                "ready": False,
                "message": "Completed revenue records are missing.",
                "available_data": "Pending receivables only",
                "required_data": "Completed revenue history"
            }
        )

    monthly_revenue = income.groupby(
        income["date"].dt.to_period("M")
    )["amount"].sum()

    average_monthly_revenue = float(monthly_revenue.mean())

    if average_monthly_revenue <= 0:
        return (
            None,
            "Average monthly revenue is unavailable.",
            {},
            {
                "ready": False,
                "message": "A positive average monthly revenue is required.",
                "available_data": "No positive average revenue",
                "required_data": "Positive completed revenue"
            }
        )

    ratio = (
        pending_receivables /
        average_monthly_revenue * 100
    )

    if ratio <= 10:
        score = 100
    elif ratio <= 25:
        score = 80
    elif ratio <= 50:
        score = 60
    elif ratio <= 100:
        score = 35
    else:
        score = 15

    return (
        score,
        "Score compares pending customer receivables with average monthly revenue.",
        {
            "pending_receivables": round(pending_receivables, 2),
            "average_monthly_revenue": round(average_monthly_revenue, 2),
            "receivables_ratio_percent": round(ratio, 2)
        },
        {
            "ready": True,
            "message": "Receivables and revenue data are available.",
            "available_data": "Payment records and completed revenue",
            "required_data": "Payment records and positive revenue"
        }
    )


# --------------------------------------------------
# 6. LIQUIDITY
# --------------------------------------------------

def liquidity_score(df, opening_cash):
    if opening_cash is None:
        return (
            None,
            "Opening cash balance was not provided.",
            {},
            {
                "ready": False,
                "message": (
                    "Enter the opening cash balance at the beginning "
                    "of the transaction period."
                ),
                "available_data": "Opening cash balance not provided",
                "required_data": "Opening cash balance"
            }
        )

    if df.empty:
        return (
            None,
            "Completed transaction history is required to evaluate liquidity.",
            {},
            {
                "ready": False,
                "message": "Add completed transactions to calculate liquidity.",
                "available_data": "0 completed transactions",
                "required_data": "Completed income and paid expenses"
            }
        )

    total_income = float(
        df.loc[df["type"] == "income", "amount"].sum()
    )

    total_expenses = float(
        df.loc[df["type"] == "expense", "amount"].sum()
    )

    current_balance = opening_cash + total_income - total_expenses

    first_date = df["date"].min()
    last_date = df["date"].max()

    days = max((last_date - first_date).days + 1, 1)

    average_daily_expenses = total_expenses / days

    if average_daily_expenses <= 0:
        return (
            None,
            "Paid expense history is required to calculate cash reserve days.",
            {
                "calculated_balance": round(current_balance, 2)
            },
            {
                "ready": False,
                "message": (
                    "Add paid expense transactions to calculate "
                    "cash reserve days."
                ),
                "available_data": "No paid expenses",
                "required_data": "Positive paid expense history"
            }
        )

    reserve_days = current_balance / average_daily_expenses

    if reserve_days >= 90:
        score = 100
    elif reserve_days >= 60:
        score = 80
    elif reserve_days >= 30:
        score = 60
    elif reserve_days >= 15:
        score = 35
    else:
        score = 10

    return (
        score,
        "Score is based on estimated cash reserve days using the supplied opening balance.",
        {
            "calculated_balance": round(current_balance, 2),
            "average_daily_expenses": round(average_daily_expenses, 2),
            "cash_reserve_days": round(reserve_days, 2)
        },
        {
            "ready": True,
            "message": "Opening cash and paid expense records are available.",
            "available_data": "Opening cash and completed transactions",
            "required_data": "Opening cash and positive paid expense history"
        }
    )


# --------------------------------------------------
# BUILD CREDIT ASSESSMENT
# --------------------------------------------------

def build_assessment(connection, opening_cash=None):
    df = get_real_transactions(connection)
    payments = get_payment_records(connection)

    results = []

    score, explanation, details, quality = revenue_consistency_score(df)
    results.append(indicator(
        "Revenue Consistency",
        score,
        WEIGHTS["revenue_consistency"],
        explanation,
        details,
        quality
    ))

    score, explanation, details, quality = expense_ratio_score(df)
    results.append(indicator(
        "Expense-to-Revenue Ratio",
        score,
        WEIGHTS["expense_ratio"],
        explanation,
        details,
        quality
    ))

    score, explanation, details, quality = cash_flow_stability_score(df)
    results.append(indicator(
        "Cash-Flow Stability",
        score,
        WEIGHTS["cash_flow_stability"],
        explanation,
        details,
        quality
    ))

    score, explanation, details, quality = payment_history_score(payments)
    results.append(indicator(
        "Payment History",
        score,
        WEIGHTS["payment_history"],
        explanation,
        details,
        quality
    ))

    score, explanation, details, quality = receivables_score(payments, df)
    results.append(indicator(
        "Outstanding Receivables",
        score,
        WEIGHTS["outstanding_receivables"],
        explanation,
        details,
        quality
    ))

    score, explanation, details, quality = liquidity_score(df, opening_cash)
    results.append(indicator(
        "Liquidity",
        score,
        WEIGHTS["liquidity"],
        explanation,
        details,
        quality
    ))

    available = [
        item for item in results
        if item["score"] is not None
    ]

    missing = [
        item for item in results
        if item["score"] is None
    ]

    available_weight = sum(
        item["weight"] for item in available
    )

    missing_weight = sum(
        item["weight"] for item in missing
    )

    if len(available) < 3 or available_weight == 0:
        overall_score = None
        rating = "Insufficient Data"

    else:
        weighted_total = sum(
            item["score"] * item["weight"]
            for item in available
        )

        overall_score = round(
            weighted_total / available_weight
        )

        if overall_score >= 80:
            rating = "Strong"
        elif overall_score >= 65:
            rating = "Good"
        elif overall_score >= 45:
            rating = "Needs Improvement"
        else:
            rating = "High Risk Indicators"

    # Score Breakdown
    score_breakdown = []

    for item in results:
        item_score = item["score"]
        item_weight = item["weight"]

        if item_score is not None and available_weight > 0:
            normalized_weight = (
                item_weight / available_weight
            ) * 100

            weighted_contribution = (
                item_score * item_weight / available_weight
            )

        else:
            normalized_weight = 0
            weighted_contribution = 0

        score_breakdown.append({
            "name": item["name"],
            "score": item_score,
            "original_weight": item_weight,
            "normalized_weight_percent": round(
                normalized_weight, 2
            ),
            "weighted_contribution": round(
                weighted_contribution, 2
            ),
            "status": item["status"],
            "included_in_overall_score": item_score is not None
        })

    # Risks and Recommendations
    risks = []
    recommendations = []

    for item in results:
        if item["score"] is None:
            risks.append(
                f"{item['name']}: {item['data_quality']['message']}"
            )

            recommendations.append(
                item["data_quality"]["message"]
            )

        elif item["score"] < 50:
            risks.append(
                f"{item['name']} needs attention."
            )

            recommendations.append(
                f"Review and improve {item['name'].lower()}."
            )

    if not risks:
        risks.append(
            "No major issues detected in the available indicators."
        )

    if not recommendations:
        recommendations.append(
            "Continue monitoring financial records and maintaining consistent performance."
        )

    ready_count = sum(
        1 for item in results
        if item["data_quality"]["ready"]
    )

    missing_count = len(results) - ready_count

    return {
        "assessment_date": date.today().isoformat(),
        "overall_score": overall_score,
        "rating": rating,

        "indicators": results,

        "available_indicators": len(available),
        "total_indicators": len(results),

        "missing_data": [
            item["name"] for item in missing
        ],

        "data_quality_summary": {
            "ready": ready_count,
            "missing": missing_count,
            "total": len(results),
            "ready_indicators": ready_count,
            "missing_indicators": missing_count,
            "total_indicators": len(results)
        },

        "score_breakdown": {
            "overall_score": overall_score,
            "original_total_weight": sum(WEIGHTS.values()),
            "available_weight": available_weight,
            "missing_weight": missing_weight,
            "available_indicators": len(available),
            "missing_indicators": len(missing),
            "calculation_method": (
                "Weighted average of available indicators. "
                "Weights are proportionally normalized when "
                "some indicators have insufficient data."
            ),
            "indicators": score_breakdown
        },

        "risks": risks,
        "recommendations": recommendations,

        "disclaimer": (
            "This is an internal business financial health assessment. "
            "It is not an official credit score, lending decision, or loan approval."
        )
    }


# --------------------------------------------------
# GET CURRENT ASSESSMENT
# --------------------------------------------------

@router.get("")
def get_credit_assessment(
    opening_cash: float | None = Query(default=None, ge=0)
):
    connection = connect_database()

    try:
        return build_assessment(connection, opening_cash)

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Credit assessment error: {str(error)}"
        )

    finally:
        connection.close()


# --------------------------------------------------
# SAVE ASSESSMENT
# --------------------------------------------------

@router.post("/assess")
def save_credit_assessment(
    opening_cash: float | None = Query(default=None, ge=0)
):
    connection = connect_database()

    try:
        ensure_history_table(connection)

        report = build_assessment(
            connection,
            opening_cash
        )

        created_at = datetime.now().astimezone().isoformat()

        connection.execute(
            """
            INSERT INTO credit_assessment_history
            (assessment_date, score, rating, report, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                report["assessment_date"],
                report["overall_score"],
                report["rating"],
                json.dumps(report),
                created_at
            )
        )

        connection.commit()

        return {
            "message": "Assessment saved successfully.",
            "assessment": report
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Assessment save error: {str(error)}"
        )

    finally:
        connection.close()


# --------------------------------------------------
# ASSESSMENT HISTORY
# --------------------------------------------------

@router.get("/history")
def get_assessment_history():
    connection = connect_database()

    try:
        ensure_history_table(connection)

        rows = connection.execute(
            """
            SELECT id, assessment_date, score, rating, created_at
            FROM credit_assessment_history
            ORDER BY id DESC
            """
        ).fetchall()

        return {
            "history": [
                {
                    "id": row[0],
                    "assessment_date": row[1],
                    "score": row[2],
                    "rating": row[3],
                    "created_at": row[4]
                }
                for row in rows
            ]
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"History error: {str(error)}"
        )

    finally:
        connection.close()


# --------------------------------------------------
# VIEW SINGLE HISTORICAL ASSESSMENT
# --------------------------------------------------

@router.get("/history/{assessment_id}")
def get_assessment_history_details(assessment_id: int):
    connection = connect_database()

    try:
        ensure_history_table(connection)

        row = connection.execute(
            """
            SELECT id, assessment_date, score, rating, report, created_at
            FROM credit_assessment_history
            WHERE id = ?
            """,
            (assessment_id,)
        ).fetchone()

        if not row:
            raise HTTPException(
                status_code=404,
                detail="Assessment history record not found."
            )

        report = json.loads(row[4])

        return {
            "id": row[0],
            "assessment_date": row[1],
            "score": row[2],
            "rating": row[3],
            "created_at": row[5],
            "assessment": report,
            "indicators": report.get("indicators", []),
            "score_breakdown": report.get("score_breakdown", {}),
            "risks": report.get("risks", []),
            "recommendations": report.get("recommendations", []),
            "data_quality_summary": report.get(
                "data_quality_summary", {}
            )
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Assessment details error: {str(error)}"
        )

    finally:
        connection.close()


# --------------------------------------------------
# COMPARE TWO ASSESSMENTS
# --------------------------------------------------

@router.get("/compare")
def compare_assessments(
    first_id: int | None = Query(default=None, ge=1),
    second_id: int | None = Query(default=None, ge=1)
):
    connection = connect_database()

    try:
        ensure_history_table(connection)

        # Automatically compare latest two records
        if first_id is None and second_id is None:
            rows = connection.execute(
                """
                SELECT id, assessment_date, score, rating, report, created_at
                FROM credit_assessment_history
                ORDER BY id DESC
                LIMIT 2
                """
            ).fetchall()

            if len(rows) < 2:
                raise HTTPException(
                    status_code=400,
                    detail="At least two saved assessments are required for comparison."
                )

            latest = rows[0]
            previous = rows[1]

        elif first_id is not None and second_id is not None:
            if first_id == second_id:
                raise HTTPException(
                    status_code=400,
                    detail="Please select two different assessments."
                )

            rows = connection.execute(
                """
                SELECT id, assessment_date, score, rating, report, created_at
                FROM credit_assessment_history
                WHERE id IN (?, ?)
                """,
                (first_id, second_id)
            ).fetchall()

            records = {row[0]: row for row in rows}

            if first_id not in records or second_id not in records:
                raise HTTPException(
                    status_code=404,
                    detail="One or both assessment records were not found."
                )

            latest = records[first_id]
            previous = records[second_id]

        else:
            raise HTTPException(
                status_code=400,
                detail="Provide both first_id and second_id, or neither."
            )

        latest_report = json.loads(latest[4])
        previous_report = json.loads(previous[4])

        latest_score = latest[2]
        previous_score = previous[2]

        if latest_score is not None and previous_score is not None:
            score_change = round(
                float(latest_score) - float(previous_score), 2
            )

            if score_change > 0:
                score_trend = "Improved"
            elif score_change < 0:
                score_trend = "Declined"
            else:
                score_trend = "Unchanged"

        else:
            score_change = None
            score_trend = "Not Available"

        previous_indicators = {
            item["name"]: item
            for item in previous_report.get("indicators", [])
        }

        indicator_comparison = []

        for current in latest_report.get("indicators", []):
            name = current.get("name")
            old = previous_indicators.get(name)

            current_score = current.get("score")
            old_score = old.get("score") if old else None

            if current_score is not None and old_score is not None:
                change = round(
                    float(current_score) - float(old_score), 2
                )
            else:
                change = None

            if change is None:
                status = "Not Comparable"
            elif change > 0:
                status = "Improved"
            elif change < 0:
                status = "Declined"
            else:
                status = "Unchanged"

            indicator_comparison.append({
                "name": name,
                "current_score": current_score,
                "previous_score": old_score,
                "change": change,
                "status": status
            })

        return {
            "latest": {
                "id": latest[0],
                "assessment_date": latest[1],
                "created_at": latest[5],
                "score": latest_score,
                "rating": latest[3]
            },
            "previous": {
                "id": previous[0],
                "assessment_date": previous[1],
                "created_at": previous[5],
                "score": previous_score,
                "rating": previous[3]
            },
            "score_change": score_change,
            "score_trend": score_trend,
            "indicator_comparison": indicator_comparison
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Assessment comparison error: {str(error)}"
        )

    finally:
        connection.close()


# --------------------------------------------------
# LATEST ASSESSMENT REPORT
# --------------------------------------------------

@router.get("/report")
def get_latest_assessment_report():
    connection = connect_database()

    try:
        ensure_history_table(connection)

        row = connection.execute(
            """
            SELECT report
            FROM credit_assessment_history
            ORDER BY id DESC
            LIMIT 1
            """
        ).fetchone()

        if not row:
            raise HTTPException(
                status_code=404,
                detail="No saved assessment report found."
            )

        return json.loads(row[0])

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Report error: {str(error)}"
        )

    finally:
        connection.close()

