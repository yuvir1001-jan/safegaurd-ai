import pandas as pd
import sqlite3
pd.set_option('display.max_column',None)
pd.set_option('display.width',None)
pd.set_option('display.max_colwidth',None)

#Database Connection

def connect_database():
    connection = sqlite3.connect("business_finance.db")  #business_finance.db is the database filename
    return connection

def create_transactions_table(connection):
    query = """
    CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        category TEXT NOT NULL,
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        description TEXT DEFAULT '',
        status TEXT DEFAULT 'Pending',
        user_id INTEGER REFERENCES users(id)
    )
    """

    connection.execute(query)

    columns = [
        row[1]
        for row in connection.execute(
            "PRAGMA table_info(transactions)"
        ).fetchall()
    ]

    if "description" not in columns:
        connection.execute(
            "ALTER TABLE transactions ADD COLUMN description TEXT DEFAULT ''"
        )

    if "status" not in columns:
        connection.execute(
            "ALTER TABLE transactions ADD COLUMN status TEXT DEFAULT 'Pending'"
        )

    if "user_id" not in columns:
        connection.execute(
            "ALTER TABLE transactions ADD COLUMN user_id INTEGER REFERENCES users(id)"
        )

    connection.commit()

def create_users_table(connection):
    connection.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)

    connection.commit()

def insert_transaction(connection, transaction):

    query = """
    SELECT * FROM transactions
    WHERE date = ?
    AND category = ?
    AND type = ?
    AND amount = ?
    """

    existing = connection.execute(query, (
        transaction["date"],
        transaction["category"],
        transaction["type"],
        transaction["amount"]
    )).fetchone()

    if existing:
        print("Transaction already exists. Skipping...")
        return

    query = """
    INSERT INTO transactions (date, category, type, amount)
    VALUES (?, ?, ?, ?)
    """

    connection.execute(query, (
        transaction["date"],
        transaction["category"],
        transaction["type"],
        transaction["amount"]
    ))

    connection.commit()

def get_database_transactions(connection, user_id=None):
    if user_id is None:
        query = "SELECT * FROM transactions"
        cursor = connection.execute(query)
    else:
        query = """
        SELECT * FROM transactions
        WHERE user_id = ?
        """
        cursor = connection.execute(query, (user_id,))

    return cursor.fetchall()


def database_to_dataframe(connection, user_id=None):
    if user_id is None:
        query = "SELECT * FROM transactions"
        df = pd.read_sql_query(query, connection)
    else:
        query = """
        SELECT * FROM transactions
        WHERE user_id = ?
        """
        df = pd.read_sql_query(
            query,
            connection,
            params=(user_id,)
        )

    return df

def insert_multiple_transactions(connection, transactions):
    for transaction in transactions: 
        insert_transaction(connection, transaction)
    print("All transactions saved successfully.")

# def insert_multiple_transactions(connections, transactions):
#     for transaction in transactions:
#         insert_transaction(connection, transaction)
#     print("all transactionns saved successfully.")

def input_transactions_to_database(connection):
    incomes = get_transactions("income")
    expenses = get_transactions("expense")
    all_transactions = incomes + expenses
    insert_multiple_transactions(connection, all_transactions)
    print("Transactions saved to database successfully.")

def get_transactions_for_calculation(connection, user_id=None):
    df = database_to_dataframe(connection, user_id)

    if df.empty:
        print("No transactions found in database.")
        return df

    df = df.drop(columns=["id", "user_id"], errors="ignore")

    raw_dates = df["date"].astype(str)

    df["date"] = pd.to_datetime(
        raw_dates,
        format="mixed",
        dayfirst=True,
        errors="coerce"
    )

    df = df.dropna(subset=["date"])
    df = df.sort_values(by="date")

    return df



def clear_test_transactions(connection):
    connection.execute("DELETE FROM transactions")
    connection.commit()
    print("All test  transactions cleared successfully.")

def get_transaction(transaction_type):
    date = input("Enter transaction date (dd/mm/yyyy): ")
    category = input("Enter category: ")
    amount = float(input("Enter amount: "))
    transaction = {
        "date" : date,
        "category" : category,
        "type" : transaction_type,
        "amount" : amount
    }
    return transaction

def get_transactions(transaction_type):
    transactions =[]
    count = int(input(f"How many {transaction_type} transactions? "))
    for i in range(count):
        transaction = get_transaction(transaction_type)
        transactions.append(transaction)
    return transactions 

def calculate_total(transactions):
    total = 0
    for transaction in transactions:
        total += transaction["amount"]
    return total

def calculate_daily_cash_flow(incomes, expenses):
    daily_data = {}
    for transaction in incomes:
        date = transaction["date"]
        amount = transaction["amount"]

        if date not in daily_data:
            daily_data[date] = {
                "income" : 0,
                "expenses" : 0
            }
        daily_data[date]["income"] += amount

    for transaction in expenses:
        date = transaction["date"]
        amount = transaction["amount"]

        if date not in daily_data:
            daily_data[date] = {
                "income" : 0,
                "expenses" : 0
            }
        daily_data[date]["expenses"] += amount

    for date in daily_data:
        income = daily_data[date]["income"]
        expenses = daily_data[date]["expenses"]
        daily_data[date]["net_cash_flow"] = income - expenses
    return daily_data

def create_dataframe(incomes, expenses):
    all_transactions = incomes + expenses
    df = pd.DataFrame(all_transactions)
    return df

def filter_transactions(df):
    income_df = df[df["type"] == "income"]
    expense_df = df[df["type"] == "expense"]

    return income_df, expense_df

def detect_unusual_spending(expense_df):

    unusual_transactions = []

    expense_df = expense_df.sort_values("date").reset_index(drop=True)
    expense_df["category"] = (
    expense_df["category"].astype(str).str.strip().str.lower()
    )
    for index, transaction in expense_df.iterrows():

        category = transaction["category"]
        amount = transaction["amount"]

        # Get previous expenses from the same category
        previous_expenses = expense_df.iloc[:index]

        previous_expenses = previous_expenses[
            previous_expenses["category"] == category
        ]["amount"]

        # Need at least 3 previous transactions
        if len(previous_expenses) < 3:
            continue

        # Calculate historical median
        historical_median = previous_expenses.median()

        # Check whether current expense is unusually high
        if amount > 1.5 * historical_median:

            unusual_transactions.append({
                "date": transaction["date"],
                "category": category,
                "amount": amount,
                "historical_median": historical_median,
                "message": "Unusually high spending detected"
            })

    return unusual_transactions

def calculate_pandas_totals(income_df, expense_df):
    total_income = income_df["amount"].sum()
    total_expenses = expense_df["amount"].sum()

    net_cash_flow = total_income - total_expenses

    return total_income, total_expenses, net_cash_flow

def category_analysis(income_df, expense_df):
    income_by_category = income_df.groupby("category")["amount"].sum()
    expense_by_category = expense_df.groupby("category")["amount"].sum()

    return income_by_category, expense_by_category

def convert_dates(df):
    df["date"] = pd.to_datetime(
        df["date"],
        format="%d/%m/%Y",
        errors="coerce"
    )

    return df

def monthly_analysis(df):
    df = df.dropna(subset=["date"]).copy()

    df["month"] = df["date"].dt.to_period("M")

    monthly_report = df.pivot_table(
        index="month",
        columns="type",
        values="amount",
        aggfunc="sum",
        fill_value=0
    )

    if "income" not in monthly_report.columns:
        monthly_report["income"] = 0

    if "expense" not in monthly_report.columns:
        monthly_report["expense"] = 0

    monthly_report["net_cash_flow"] = (
        monthly_report["income"] - monthly_report["expense"]
    )

    return monthly_report

def sort_transactions(df):
    df = df.sort_values(by="date", ascending=True)
    df = df.reset_index(drop=True)

    return df

def validate_amounts(df):
    invalid_amounts = df[
        df["amount"].isna() | (df["amount"] <= 0)
    ]

    valid_df = df[
        df["amount"].notna() & (df["amount"] > 0)
    ].copy()

    return valid_df, invalid_amounts

def validate_missing_data(df):
    required_columns = ["date", "category", "type", "amount"]

    missing_data = df[df[required_columns].isna().any(axis=1)]

    valid_data = df.dropna(subset=required_columns).copy()

    return valid_data, missing_data

def detect_duplicates(df):
    duplicates = df[
        df.duplicated(
            subset=["date", "category", "type", "amount"],
            keep=False
        )
    ]

    unique_transactions = df.drop_duplicates(
        subset=["date", "category", "type", "amount"]
    )

    return unique_transactions, duplicates

def get_opening_balance():
    opening_cash = float(input("Enter opening cash balance: "))
    return opening_cash

def calculate_running_balance(df, opening_cash):

    daily_summary = df.pivot_table(
        index="date",
        columns="type",
        values="amount",
        aggfunc="sum",
        fill_value=0
    )

    if "income" not in daily_summary.columns:
        daily_summary["income"] = 0

    if "expense" not in daily_summary.columns:
        daily_summary["expense"] = 0

    # Include every calendar date
    all_dates = pd.date_range(
        start=daily_summary.index.min(),
        end=daily_summary.index.max(),
        freq="D"
    )

    daily_summary = daily_summary.reindex(
        all_dates,
        fill_value=0
    )

    daily_summary["net_cash_flow"] = (
        daily_summary["income"] - daily_summary["expense"]
    )

    daily_summary["closing_balance"] = (
        opening_cash + daily_summary["net_cash_flow"].cumsum()
    )

    return daily_summary

def monthly_cash_report(df):
    monthly_report = df.groupby(
        [df["date"].dt.to_period("M"), "type"]
    )["amount"].sum().unstack(fill_value=0)

    if "income" not in monthly_report.columns:
        monthly_report["income"] = 0

    if "expense" not in monthly_report.columns:
        monthly_report["expense"] = 0

    monthly_report["net_cash_flow"] = (
        monthly_report["income"] - monthly_report["expense"]
    )

    return monthly_report

def cash_flow_status(net_cash_flow):
    if net_cash_flow > 0:
        return "Positive Cash Flow"

    elif net_cash_flow < 0:
        return "Negative Cash Flow"

    else:
        return "Break-even Cash Flow"

def check_cash_alert(daily_summary, minimum_balance):
    alerts = daily_summary[
        daily_summary["closing_balance"] < minimum_balance
    ]

    return alerts

def financial_summary(opening_cash, total_income, total_expenses):
    net_cash_flow = total_income - total_expenses
    closing_cash = opening_cash + net_cash_flow

    summary = {
        "opening_cash": opening_cash,
        "total_income": total_income,
        "total_expenses": total_expenses,
        "net_cash_flow": net_cash_flow,
        "closing_cash": closing_cash,
        "status": cash_flow_status(net_cash_flow)
    }

    return summary
    
# Historical Cash Flow Analysis

def historical_cash_flow_analysis(df):
    historical_report = monthly_cash_report(df)
    return historical_report


# Calculate Average Daily Income and Expenses

def calculate_average_daily_values(df):

    
    data = df.copy()

    
    data["date"] = data["date"].dt.normalize()

    
    daily_history = data.pivot_table(
        index="date",
        columns="type",
        values="amount",
        aggfunc="sum",
        fill_value=0
    )

    
    if "income" not in daily_history.columns:
        daily_history["income"] = 0

    if "expense" not in daily_history.columns:
        daily_history["expense"] = 0

    
    all_dates = pd.date_range(
        start=daily_history.index.min(),
        end=daily_history.index.max(),
        freq="D"
    )

    daily_history = daily_history.reindex(
        all_dates,
        fill_value=0
    )

    
    average_income = daily_history["income"].mean()
    average_expenses = daily_history["expense"].mean()

    return daily_history, average_income, average_expenses



def calculate_moving_averages(daily_history):

    moving_average = daily_history.copy()

    moving_average["income_7day_avg"] = (
        moving_average["income"].rolling(
            window=7,
            min_periods=1
        ).mean()
    )

    moving_average["expense_7day_avg"] = (
        moving_average["expense"].rolling(
            window=7,
            min_periods=1
        ).mean()
    )

    return moving_average


# 30, 60, and 90-day forecast

def generate_forecast(current_balance, last_date, moving_average, days):

    
    latest_income = moving_average["income_7day_avg"].iloc[-1]
    latest_expenses = moving_average["expense_7day_avg"].iloc[-1]

    
    future_dates = pd.date_range(
        start=last_date + pd.Timedelta(days=1),
        periods=days,
        freq="D"
    )

    
    forecast = pd.DataFrame({
        "date": future_dates,
        "forecast_income": latest_income,
        "forecast_expenses": latest_expenses
    })

    
    forecast["net_cash_flow"] = (
        forecast["forecast_income"] -
        forecast["forecast_expenses"]
    )

    
    forecast["closing_balance"] = (
        current_balance +
        forecast["net_cash_flow"].cumsum()
    )

    return forecast


# Forecast Report

def generate_forecast_report(forecasts):

    report = []

    for period, forecast in forecasts.items():

        report.append({
            "Forecast Period": period,
            "Total Expected Income": forecast["forecast_income"].sum(),
            "Total Expected Expenses": forecast["forecast_expenses"].sum(),
            "Expected Net Cash Flow": forecast["net_cash_flow"].sum(),
            "Expected Closing Balance": forecast["closing_balance"].iloc[-1]
        })

    return pd.DataFrame(report)


# Predicting possible cash shortage

def predict_cash_shortage(forecast, minimum_balance):

    shortage = forecast[
        forecast["closing_balance"] < minimum_balance
    ]

    if shortage.empty:
        return None

    
    first_shortage = shortage.iloc[0]

    return {
        "shortage_date": first_shortage["date"],
        "expected_balance": first_shortage["closing_balance"]
    }

# Analyse Income and Expense Trends

def analyse_financial_trends(monthly_report):

    # Check whether enough monthly data is available
    if len(monthly_report) < 2:
        return {
            "income_trend": "Not enough data",
            "expense_trend": "Not enough data"
        }

    
    previous_month = monthly_report.iloc[-2]
    current_month = monthly_report.iloc[-1]

    previous_income = previous_month["income"]
    current_income = current_month["income"]

    previous_expenses = previous_month["expense"]
    current_expenses = current_month["expense"]

   
    if current_income > previous_income:
        income_trend = "Increasing"
    elif current_income < previous_income:
        income_trend = "Decreasing"
    else:
        income_trend = "Stable"

    
    if current_expenses > previous_expenses:
        expense_trend = "Increasing"
    elif current_expenses < previous_expenses:
        expense_trend = "Decreasing"
    else:
        expense_trend = "Stable"

    return {
        "income_trend": income_trend,
        "expense_trend": expense_trend
    }




def analyse_cash_flow_health(
    total_income,
    total_expenses,
    current_balance,
    average_daily_expenses
):

    net_cash_flow = total_income - total_expenses

    
    if total_income > 0:
        expense_ratio = (total_expenses / total_income) * 100
    else:
        expense_ratio = None

    
    if average_daily_expenses > 0:
        cash_reserve_days = current_balance / average_daily_expenses
    else:
        cash_reserve_days = None

    if net_cash_flow > 0:
        cash_status = "Healthy"
    elif net_cash_flow < 0:
        cash_status = "Needs Attention"
    else:
        cash_status = "Break-even"

    return {
    "net_cash_flow": float(net_cash_flow),
    "expense_ratio": (
        float(expense_ratio) if expense_ratio is not None else None
    ),
    "cash_reserve_days": (
        float(cash_reserve_days)
        if cash_reserve_days is not None else None
    ),
    "cash_status": cash_status
}


# Identify Financial Risk Indicators

def identify_financial_risks(
    health_report,
    moving_average,
    current_balance,
    minimum_balance
):

    risks = []

    # Risk 1: Negative historical cash flow
    if health_report["net_cash_flow"] < 0:
        risks.append("Business has negative cash flow.")

    # Risk 2: Expenses are consuming a large share of income
    expense_ratio = health_report["expense_ratio"]

    if expense_ratio is None:
        risks.append("Income is zero or unavailable; expense ratio cannot be calculated.")
    elif expense_ratio > 80:
        risks.append("Expenses are consuming more than 80% of income.")

    # Risk 3: Low cash reserves
    reserve_days = health_report["cash_reserve_days"]

    if reserve_days is not None and reserve_days < 30:
        risks.append("Cash reserves may cover less than 30 days of expenses.")

    # Risk 4: Current balance below the required minimum
    if current_balance < minimum_balance:
        risks.append("Current cash balance is below the minimum threshold.")

    # Risk 5: Recent average daily cash flow is negative
    latest_net_average = (
        moving_average["income_7day_avg"].iloc[-1]
        - moving_average["expense_7day_avg"].iloc[-1]
    )

    if latest_net_average < 0:
        risks.append("Recent 7-day average cash flow is negative.")

    if not risks:
        risks.append("No major financial risk indicators detected.")

    return risks


# Generate Financial Insights and Recommendations

def generate_financial_insights(trends, health_report, risks):

    insights = []

    # Income insights
    if trends["income_trend"] == "Increasing":
        insights.append("Business income is increasing compared to the previous month.")

    elif trends["income_trend"] == "Decreasing":
        insights.append("Business income is decreasing. Review sales and revenue sources.")

    elif trends["income_trend"] == "Stable":
        insights.append("Business income is stable.")

    else:
        insights.append("More monthly data is needed to analyse income trends.")

    # Expense insights
    if trends["expense_trend"] == "Increasing":
        insights.append("Expenses are increasing. Review operating costs.")

    elif trends["expense_trend"] == "Decreasing":
        insights.append("Expenses are decreasing.")

    elif trends["expense_trend"] == "Stable":
        insights.append("Expenses are stable.")

    else:
        insights.append("More monthly data is needed to analyse expense trends.")

    # Cash flow insights
    if health_report["cash_status"] == "Healthy":
        insights.append("The business currently has positive net cash flow.")

    elif health_report["cash_status"] == "Needs Attention":
        insights.append("The business is spending more than it earns. Review expenses and collections.")

    else:
        insights.append("Income and expenses are currently equal.")

    # Expense ratio insight
    expense_ratio = health_report["expense_ratio"]

    if expense_ratio is not None:
        if expense_ratio > 80:
            insights.append("Reduce or control expenses to improve the cash flow position.")
        elif expense_ratio <= 50:
            insights.append("Expenses are relatively low compared to income.")
        else:
            insights.append("Monitor the proportion of income being spent.")

    # Cash reserve insight
    reserve_days = health_report["cash_reserve_days"]

    if reserve_days is not None:
        if reserve_days < 30:
            insights.append("Consider building a larger cash reserve.")
        else:
            insights.append("Current cash reserves cover at least 30 days of average expenses.")

    # Risk summary
    if risks and risks[0] != "No major financial risk indicators detected.":
        insights.append("Review the financial risk indicators listed in the report.")

    return insights


def calculate_cash_flow():

    #Retrieve transactions from SQLite
    connection = connect_database()

    df = get_transactions_for_calculation(connection)

    connection.close()

    if df.empty:
        print("No transactions available for calculation.")
        return

    # Sort and separate transactions
    df = sort_transactions(df)

    income_df, expense_df = filter_transactions(df)

    # Get opening balance
    opening_cash = get_opening_balance()

    # Calculate totals
    total_income, total_expenses, net_cash_flow = calculate_pandas_totals(
        income_df, expense_df
    )

    # Category-wise analysis
    income_category, expense_category = category_analysis(
        income_df, expense_df
    )

    # Daily and monthly reports
    daily_summary = calculate_running_balance(df, opening_cash)

    monthly_report = monthly_cash_report(df)

    # Cash flow status and minimum balance
    status = cash_flow_status(net_cash_flow)

    minimum_balance = float(
        input("Enter minimum cash balance threshold: ")
    )

    alerts = check_cash_alert(daily_summary, minimum_balance)

    summary = financial_summary(
        opening_cash, total_income, total_expenses
    )

    # Historical cash flow analysis
    historical_report = historical_cash_flow_analysis(df)

    # Calculate average daily values
    daily_history, average_income, average_expenses = (
        calculate_average_daily_values(df)
    )

    # Calculate moving averages
    moving_average = calculate_moving_averages(daily_history)

    # Generate 30, 60 and 90-day forecasts
    current_balance = daily_summary["closing_balance"].iloc[-1]
    last_date = daily_history.index[-1]

    forecast_30 = generate_forecast(
        current_balance, last_date, moving_average, 30
    )

    forecast_60 = generate_forecast(
        current_balance, last_date, moving_average, 60
    )

    forecast_90 = generate_forecast(
        current_balance, last_date, moving_average, 90
    )

    forecasts = {
        "30 Days": forecast_30,
        "60 Days": forecast_60,
        "90 Days": forecast_90
    }

    forecast_report = generate_forecast_report(forecasts)

    # Predict possible cash shortages
    shortage_30 = predict_cash_shortage(
        forecast_30, minimum_balance
    )

    shortage_60 = predict_cash_shortage(
        forecast_60, minimum_balance
    )

    shortage_90 = predict_cash_shortage(
        forecast_90, minimum_balance
    )

    # Financial trends
    trends = analyse_financial_trends(monthly_report)

    # Cash flow health
    health_report = analyse_cash_flow_health(
        total_income,
        total_expenses,
        current_balance,
        average_expenses
    )

    # Identify financial risks
    risks = identify_financial_risks(
        health_report,
        moving_average,
        current_balance,
        minimum_balance
    )

    #Generate financial insights
    insights = generate_financial_insights(
        trends,
        health_report,
        risks
    )

    # Display reports
    print("\n===== CASH FLOW SUMMARY =====")
    print(summary)

    print("\n===== TOTAL INCOME =====")
    print(total_income)

    print("\n===== TOTAL EXPENSES =====")
    print(total_expenses)

    print("\n===== NET CASH FLOW =====")
    print(net_cash_flow)

    print("\n===== CASH FLOW STATUS =====")
    print(status)

    print("\n===== DAILY CASH FLOW =====")
    print(daily_summary)

    print("\n===== MONTHLY CASH REPORT =====")
    print(monthly_report)

    print("\n===== INCOME CATEGORY ANALYSIS =====")
    print(income_category)

    print("\n===== EXPENSE CATEGORY ANALYSIS =====")
    print(expense_category)

    print("\n===== HISTORICAL CASH FLOW =====")
    print(historical_report)

    print("\n===== AVERAGE DAILY INCOME =====")
    print(average_income)

    print("\n===== AVERAGE DAILY EXPENSES =====")
    print(average_expenses)

    print("\n===== MOVING AVERAGES =====")
    print(moving_average)

    print("\n===== FORECAST REPORT =====")
    print(forecast_report)

    print("\n===== CASH SHORTAGE PREDICTIONS =====")

    for period, shortage in [
        ("30 Days", shortage_30),
        ("60 Days", shortage_60),
        ("90 Days", shortage_90)
    ]:
        print(f"\n{period}:")
        if shortage is None:
            print("No cash shortage predicted.")
        else:
            print(shortage)

    print("\n===== FINANCIAL TRENDS =====")
    print(trends)

    print("\n===== CASH FLOW HEALTH =====")
    print(health_report)

    print("\n===== FINANCIAL RISKS =====")
    for risk in risks:
        print("-", risk)

    print("\n===== FINANCIAL INSIGHTS =====")
    for insight in insights:
        print("-", insight)

    print("\n===== CASH ALERTS =====")
    for alert in alerts:
        print("-", alert)


if __name__ == "__main__":
   
    calculate_cash_flow()











