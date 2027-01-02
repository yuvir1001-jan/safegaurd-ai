import pandas as pd
from fastapi import APIRouter, HTTPException, Depends
from backend.auth import get_current_user
from backend.calculator import (
    connect_database,
    get_database_transactions,
    get_transactions_for_calculation,
    filter_transactions,
    calculate_pandas_totals,
    calculate_average_daily_values,
    calculate_moving_averages,
    generate_forecast,
    monthly_analysis,
    analyse_financial_trends,
    analyse_cash_flow_health,
    identify_financial_risks,
    generate_financial_insights,
    detect_unusual_spending
)
from backend.models.cashflow_models import (
    CashFlowRequest,
    CashFlowSummaryResponse,
    CashFlowBaselineResponse
)
from backend.models.cashflow_models import (
    CashFlowForecastResponse,
    FinancialInsightsResponse
)

router = APIRouter( 
    prefix = "/api/cashflow",
    tags=["Cash Flow"]
)

@router.get("/baseline", response_model=CashFlowBaselineResponse)
def get_cashflow_baseline(
    opening_cash: float,
    minimum_balance: float,
    current_user: dict = Depends(get_current_user)
):
    connection = connect_database()

    try:
        df = get_transactions_for_calculation(connection, current_user["id"])
        if df.empty:
            raise HTTPException(
                status_code=400,
                detail="No transactions available. Add transactions first."
            )
        income_df, expense_df = filter_transactions(df)
        total_income, total_expenses, net_cash_flow = (
            calculate_pandas_totals(income_df, expense_df)
        )
        daily_history, average_income, average_expenses = (
            calculate_average_daily_values(df)
        )
        current_balance = opening_cash + total_income - total_expenses
        return {
            "opening_cash": float(current_balance),
            "expected_inflow": float(average_income * 30),
            "expected_outflow": float(average_expenses * 30),
            "safe_limit": float(minimum_balance),
            "total_income": float(total_income),
            "total_expenses": float(total_expenses),
            "net_cash_flow": float(net_cash_flow)
        }
    finally:
        connection.close()

@router.get("/transactions")
def get_cashflow_transactions(current_user: dict = Depends(get_current_user)):

    connection = connect_database()

    try:
        transactions = get_database_transactions(connection, current_user["id"])

        return {
            "total_transactions": len(transactions),
            "transactions": [
                {
                    "id": transaction[0],
                    "date": transaction[1],
                    "category": transaction[2],
                    "type": transaction[3],
                    "amount": float(transaction[4])
                }
                for transaction in transactions
            ]
        }

    finally:
        connection.close()

@router.get("/summary", response_model=CashFlowSummaryResponse)
def get_cashflow_summary(opening_cash: float, current_user: dict = Depends(get_current_user)):

    connection = connect_database()

    try:
        df = get_transactions_for_calculation(connection, current_user["id"])

        if df.empty:
            total_income = 0
            total_expenses = 0
            net_cash_flow = 0
        else:
            income_df, expense_df = filter_transactions(df)

            total_income, total_expenses, net_cash_flow = (
            calculate_pandas_totals(income_df, expense_df)
        )

        current_balance = opening_cash + net_cash_flow

        return {
            "total_income": float(total_income),
            "total_expenses": float(total_expenses),
            "net_cash_flow": float(net_cash_flow),
            "current_balance": float(current_balance),
            "total_transactions": int(len(df))
        }

    finally:
            connection.close()

@router.get("/monthly-analysis")
def get_monthly_analysis(current_user: dict = Depends(get_current_user)):

    connection = connect_database()

    try:
        df = get_transactions_for_calculation(connection, current_user["id"])

        if df.empty:
            return {"monthly_data": []}

        monthly_report = monthly_analysis(df)

        monthly_data = []

        for month, row in monthly_report.iterrows():
            monthly_data.append({
                "month": str(month),
                "income": float(row["income"]),
                "expense": float(row["expense"]),
                "net_cash_flow": float(row["net_cash_flow"])
            })

        return {"monthly_data": monthly_data}

    finally:
        connection.close()

@router.get("/forecast", response_model=CashFlowForecastResponse)
def get_cashflow_forecast(
    opening_cash: float,
    minimum_balance: float,
    current_user: dict = Depends(get_current_user)
):

    connection = connect_database()

    try:
        df = get_transactions_for_calculation(connection, current_user["id"])

        if df.empty:
            raise HTTPException(
                status_code=400,
                detail="No transactions available."
            )

        income_df, expense_df = filter_transactions(df)
        print("All transaction types:", df["type"].unique())
        print("Income records:", len(income_df))
        print("Expense records:", len(expense_df))
        print("Expense data:")
        print(expense_df)

        total_income, total_expenses, net_cash_flow = (
            calculate_pandas_totals(income_df, expense_df)
        )

        current_balance = opening_cash + net_cash_flow

        daily_history, average_income, average_expenses = (
            calculate_average_daily_values(df)
        )

        moving_average = calculate_moving_averages(daily_history)
        print("Daily history:")
        print(daily_history.tail(15))

        print("Latest moving averages:")
        print(moving_average.tail(7))

        last_date = pd.to_datetime(df["date"]).max()

        forecasts = {}

        for days in [30, 60, 90]:

            forecast = generate_forecast(
                current_balance,
                last_date,
                moving_average,
                days
            )

            forecasts[f"{days}_days"] = (
                forecast.to_dict(orient="records")
            )

        return {
            "current_balance": float(current_balance),
            "forecasts": forecasts
        }

    finally:
        connection.close()

@router.get("/insights", response_model=FinancialInsightsResponse)
def get_financial_insights(
    opening_cash: float,
    minimum_balance: float,
    current_user: dict = Depends(get_current_user)
):

    connection = connect_database()

    try:
        df = get_transactions_for_calculation(connection, current_user["id"])

        if df.empty:
            raise HTTPException(
                status_code=400,
                detail="No transactions available."
            )

        income_df, expense_df = filter_transactions(df)
       

        total_income, total_expenses, net_cash_flow = (
            calculate_pandas_totals(income_df, expense_df)
        )

        current_balance = opening_cash + net_cash_flow

        daily_history, average_income, average_expenses = (
            calculate_average_daily_values(df)
        )

        moving_average = calculate_moving_averages(daily_history)

        monthly_report = monthly_analysis(df)

        trends = analyse_financial_trends(monthly_report)

        health_report = analyse_cash_flow_health(
            total_income,
            total_expenses,
            current_balance,
            average_expenses
        )

        risks = identify_financial_risks(
            health_report,
            moving_average,
            current_balance,
            minimum_balance
        )

        insights = generate_financial_insights(
            trends,
            health_report,
            risks
        )

        return {
            "trends": trends,
            "health": health_report,
            "risks": risks,
            "insights": insights
        }

    finally:
        connection.close()

@router.get("/unusual-spending")
def get_unusual_spending(current_user: dict = Depends(get_current_user)):

    connection = connect_database()

    try:
        df = get_transactions_for_calculation(connection, current_user["id"])

        if df.empty:
            return {
                "total_alerts": 0,
                "unusual_transactions": []
            }

        # Separate expenses from income
        income_df, expense_df = filter_transactions(df)

        # Detect unusual expenses
        unusual_transactions = detect_unusual_spending(expense_df)

        return {
            "total_alerts": len(unusual_transactions),
            "unusual_transactions": unusual_transactions
        }

    finally:
        connection.close()