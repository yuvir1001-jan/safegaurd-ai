
from datetime import date
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import calculator
import pandas as pd
import io


app = FastAPI(title="CashGuard AI API")


# Allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Create database and update existing tables
def setup_database():
    connection = calculator.connect_database()

    try:
        calculator.create_transactions_table(connection)

        # Update transactions table
        columns = [
            row[1] for row in connection.execute(
                "PRAGMA table_info(transactions)"
            ).fetchall()
        ]

        if "description" not in columns:
            connection.execute(
                "ALTER TABLE transactions ADD COLUMN description TEXT"
            )

        if "status" not in columns:
            connection.execute(
                "ALTER TABLE transactions ADD COLUMN status TEXT DEFAULT 'Pending'"
            )

        # Create payments table
        connection.execute("""
            CREATE TABLE IF NOT EXISTS payments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                payment_type TEXT NOT NULL,
                name TEXT NOT NULL,
                invoice TEXT,
                amount REAL NOT NULL,
                due_date TEXT NOT NULL,
                description TEXT,
                status TEXT DEFAULT 'Pending'
            )
        """)

        # Add transaction link to payments table
        payment_columns = [
            row[1] for row in connection.execute(
                "PRAGMA table_info(payments)"
            ).fetchall()
        ]

        if "transaction_id" not in payment_columns:
            connection.execute(
                "ALTER TABLE payments ADD COLUMN transaction_id INTEGER"
            )

        # Create business profile table
        connection.execute("""
            CREATE TABLE IF NOT EXISTS business_profile (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                business_name TEXT NOT NULL,
                industry TEXT NOT NULL,
                business_type TEXT NOT NULL,
                monthly_revenue REAL NOT NULL,
                monthly_expenses REAL NOT NULL,
                business_age INTEGER NOT NULL,
                financial_year TEXT NOT NULL
            )
        """)

        # Add current_cash column if it does not exist
        profile_columns = [
            row[1] for row in connection.execute(
                "PRAGMA table_info(business_profile)"
            ).fetchall()
        ]

        if "current_cash" not in profile_columns:
            connection.execute(
                """
                ALTER TABLE business_profile
                ADD COLUMN current_cash REAL DEFAULT 0
                """
            )

        connection.commit()

    finally:
        connection.close()


@app.on_event("startup")
def startup():
    setup_database()


# Transaction data format
class Transaction(BaseModel):
    type: str
    amount: float = Field(gt=0)
    category: str
    date: str
    description: str = ""
    status: str = "Pending"


# Payment data format
class Payment(BaseModel):
    type: str
    name: str
    invoice: str = ""
    amount: float = Field(gt=0)
    due_date: str
    description: str = ""


class PaymentStatus(BaseModel):
    status: str


# Business profile data format
class BusinessProfile(BaseModel):
    businessName: str
    industry: str
    businessType: str
    monthlyRevenue: float = Field(ge=0)
    monthlyExpenses: float = Field(ge=0)
    businessAge: int = Field(ge=0, le=200)
    financialYear: str
    currentCash: float = Field(ge=0)


# Convert database row into API response
def format_transaction(row):
    return {
        "id": f"CG-{1049 + row[0]}",
        "type": row[3],
        "amount": row[4],
        "date": row[1],
        "category": row[2],
        "description": row[5] or "",
        "status": row[6] or "Pending",
    }


# Home route
@app.get("/")
def home():
    return {"message": "CashGuard AI API is running"}


# Get all transactions
@app.get("/transactions")
def get_transactions():
    connection = calculator.connect_database()

    try:
        rows = connection.execute(
            """
            SELECT id, date, category, type, amount,
                   description, status
            FROM transactions
            ORDER BY id DESC
            """
        ).fetchall()

        return [format_transaction(row) for row in rows]

    finally:
        connection.close()


# Add new transaction
@app.post("/transactions")
def add_transaction(transaction: Transaction):

    if transaction.type not in ["income", "expense"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid transaction type"
        )

    if transaction.status not in ["Pending", "Received", "Paid"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid transaction status"
        )

    connection = calculator.connect_database()

    try:
        cursor = connection.execute(
            """
            INSERT INTO transactions
            (date, category, type, amount, description, status)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                transaction.date,
                transaction.category,
                transaction.type,
                transaction.amount,
                transaction.description,
                transaction.status,
            )
        )

        connection.commit()
        new_id = cursor.lastrowid

        row = connection.execute(
            """
            SELECT id, date, category, type, amount,
                   description, status
            FROM transactions
            WHERE id = ?
            """,
            (new_id,)
        ).fetchone()

        return format_transaction(row)

    finally:
        connection.close()


# Delete transaction
@app.delete("/transactions/{transaction_id}")
def delete_transaction(transaction_id: str):

    if not transaction_id.startswith("CG-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid transaction ID"
        )

    try:
        database_id = int(transaction_id[3:]) - 1049
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid transaction ID"
        )

    connection = calculator.connect_database()

    try:
        cursor = connection.execute(
            "DELETE FROM transactions WHERE id = ?",
            (database_id,)
        )

        connection.commit()

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Transaction not found"
            )

        return {"message": "Transaction deleted successfully"}

    finally:
        connection.close()


# Upload CSV or Excel file
@app.post("/transactions/upload")
async def upload_transactions(file: UploadFile = File(...)):

    filename = (file.filename or "").lower()

    if not (filename.endswith(".csv") or filename.endswith(".xlsx")):
        raise HTTPException(
            status_code=400,
            detail="Only CSV and XLSX files are supported"
        )

    try:
        contents = await file.read()

        if filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(contents))
        else:
            df = pd.read_excel(
                io.BytesIO(contents),
                engine="openpyxl"
            )

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Unable to read file. Please check the file format."
        )

    df.columns = df.columns.str.strip().str.lower()

    required_columns = ["date", "category", "type", "amount"]

    missing_columns = [
        column for column in required_columns
        if column not in df.columns
    ]

    if missing_columns:
        raise HTTPException(
            status_code=400,
            detail=f"Missing columns: {', '.join(missing_columns)}"
        )

    connection = calculator.connect_database()

    imported = 0
    skipped = 0
    errors = []

    try:
        for index, row in df.iterrows():

            try:
                transaction_type = str(row["type"]).strip().lower()
                category = str(row["category"]).strip()

                amount = pd.to_numeric(
                    row["amount"], errors="coerce"
                )

                date_value = pd.to_datetime(
                    row["date"],
                    dayfirst=True,
                    errors="coerce"
                )

                if pd.isna(date_value):
                    raise ValueError("Invalid date")

                if transaction_type not in ["income", "expense"]:
                    raise ValueError("Type must be income or expense")

                if not category or category.lower() == "nan":
                    raise ValueError("Category is missing")

                if pd.isna(amount) or amount <= 0:
                    raise ValueError("Amount must be greater than zero")

                date_value = date_value.strftime("%Y-%m-%d")

                description = ""
                if "description" in df.columns and pd.notna(row["description"]):
                    description = str(row["description"]).strip()

                status = "Pending"
                if "status" in df.columns and pd.notna(row["status"]):
                    status = str(row["status"]).strip().title()

                if status not in ["Pending", "Received", "Paid"]:
                    raise ValueError("Invalid status")

                existing = connection.execute(
                    """
                    SELECT id FROM transactions
                    WHERE date = ? AND category = ?
                    AND type = ? AND amount = ?
                    """,
                    (
                        date_value,
                        category,
                        transaction_type,
                        float(amount)
                    )
                ).fetchone()

                if existing:
                    skipped += 1
                    continue

                connection.execute(
                    """
                    INSERT INTO transactions
                    (date, category, type, amount, description, status)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        date_value,
                        category,
                        transaction_type,
                        float(amount),
                        description,
                        status
                    )
                )

                imported += 1

            except Exception as error:
                errors.append(f"Row {index + 2}: {str(error)}")

        connection.commit()

    finally:
        connection.close()

    return {
        "message": "File processing completed",
        "imported": imported,
        "skipped_duplicates": skipped,
        "failed": len(errors),
        "errors": errors
    }


# Get customer and supplier payments
@app.get("/payments")
def get_payments(payment_type: str = None):

    connection = calculator.connect_database()

    try:
        if payment_type:
            if payment_type not in ["customer", "supplier"]:
                raise HTTPException(
                    status_code=400,
                    detail="Invalid payment type"
                )

            rows = connection.execute(
                """
                SELECT * FROM payments
                WHERE payment_type = ?
                ORDER BY id DESC
                """,
                (payment_type,)
            ).fetchall()

        else:
            rows = connection.execute(
                "SELECT * FROM payments ORDER BY id DESC"
            ).fetchall()

        return [
            {
                "id": row[0],
                "type": row[1],
                "name": row[2],
                "invoice": row[3] or "",
                "amount": row[4],
                "dueDate": row[5],
                "description": row[6] or "",
                "status": row[7]
            }
            for row in rows
        ]

    finally:
        connection.close()


# Add customer or supplier payment
@app.post("/payments")
def add_payment(payment: Payment):

    if payment.type not in ["customer", "supplier"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid payment type"
        )

    connection = calculator.connect_database()

    try:
        cursor = connection.execute(
            """
            INSERT INTO payments
            (payment_type, name, invoice, amount, due_date,
             description, status)
            VALUES (?, ?, ?, ?, ?, ?, 'Pending')
            """,
            (
                payment.type,
                payment.name,
                payment.invoice,
                payment.amount,
                payment.due_date,
                payment.description
            )
        )

        connection.commit()
        new_id = cursor.lastrowid

        row = connection.execute(
            "SELECT * FROM payments WHERE id = ?",
            (new_id,)
        ).fetchone()

        return {
            "id": row[0],
            "type": row[1],
            "name": row[2],
            "invoice": row[3] or "",
            "amount": row[4],
            "dueDate": row[5],
            "description": row[6] or "",
            "status": row[7]
        }

    finally:
        connection.close()


# Update payment status and sync with transactions
@app.patch("/payments/{payment_id}/status")
def update_payment_status(
    payment_id: int,
    payment_status: PaymentStatus
):

    connection = calculator.connect_database()

    try:
        payment = connection.execute(
            """
            SELECT payment_type, name, invoice, amount,
                   due_date, description, transaction_id
            FROM payments
            WHERE id = ?
            """,
            (payment_id,)
        ).fetchone()

        if not payment:
            raise HTTPException(
                status_code=404,
                detail="Payment not found"
            )

        payment_type = payment[0]
        name = payment[1]
        invoice = payment[2] or ""
        amount = payment[3]
        transaction_id = payment[6]

        allowed_statuses = (
            ["Pending", "Received"]
            if payment_type == "customer"
            else ["Pending", "Paid"]
        )

        new_status = payment_status.status

        if new_status not in allowed_statuses:
            raise HTTPException(
                status_code=400,
                detail="Invalid payment status"
            )

        if new_status == "Pending":

            if transaction_id is not None:
                connection.execute(
                    "DELETE FROM transactions WHERE id = ?",
                    (transaction_id,)
                )

                transaction_id = None

        else:

            if transaction_id is None:

                transaction_type = (
                    "income" if payment_type == "customer"
                    else "expense"
                )

                category = (
                    "Customer Payment" if payment_type == "customer"
                    else "Supplier Payment"
                )

                description = f"{name} - Invoice: {invoice}"

                cursor = connection.execute(
                    """
                    INSERT INTO transactions
                    (date, category, type, amount, description, status)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        date.today().isoformat(),
                        category,
                        transaction_type,
                        amount,
                        description,
                        new_status
                    )
                )

                transaction_id = cursor.lastrowid

        connection.execute(
            """
            UPDATE payments
            SET status = ?, transaction_id = ?
            WHERE id = ?
            """,
            (new_status, transaction_id, payment_id)
        )

        connection.commit()

        return {
            "message": "Payment and transaction updated successfully",
            "payment_id": payment_id,
            "status": new_status
        }

    except HTTPException:
        connection.rollback()
        raise

    except Exception:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update payment and transaction"
        )

    finally:
        connection.close()


# Delete payment
@app.delete("/payments/{payment_id}")
def delete_payment(payment_id: int):

    connection = calculator.connect_database()

    try:
        cursor = connection.execute(
            "DELETE FROM payments WHERE id = ?",
            (payment_id,)
        )

        connection.commit()

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Payment not found"
            )

        return {"message": "Payment deleted successfully"}

    finally:
        connection.close()


# Cash Flow Forecast API
@app.get("/forecast")
def get_cash_flow_forecast():

    connection = calculator.connect_database()

    try:
        df = calculator.get_transactions_for_calculation(connection)
    finally:
        connection.close()

    if df.empty:
        return {
            "available": False,
            "message": "No transactions available for forecasting.",
            "forecasts": [],
            "chart": []
        }

    df = calculator.sort_transactions(df)

    income_df, expense_df = calculator.filter_transactions(df)

    total_income, total_expenses, net_cash_flow = (
        calculator.calculate_pandas_totals(
            income_df, expense_df
        )
    )

    daily_history, average_income, average_expenses = (
        calculator.calculate_average_daily_values(df)
    )

    moving_average = calculator.calculate_moving_averages(
        daily_history
    )

    current_balance = float(net_cash_flow)
    last_date = daily_history.index[-1]

    forecast_30 = calculator.generate_forecast(
        current_balance, last_date, moving_average, 30
    )

    forecast_60 = calculator.generate_forecast(
        current_balance, last_date, moving_average, 60
    )

    forecast_90 = calculator.generate_forecast(
        current_balance, last_date, moving_average, 90
    )

    forecasts = {
        "30 Days": forecast_30,
        "60 Days": forecast_60,
        "90 Days": forecast_90
    }

    report = calculator.generate_forecast_report(forecasts)

    forecast_results = []

    for _, row in report.iterrows():
        forecast_results.append({
            "period": row["Forecast Period"],
            "expected_income": float(row["Total Expected Income"]),
            "expected_expenses": float(row["Total Expected Expenses"]),
            "net_cash_flow": float(row["Expected Net Cash Flow"]),
            "closing_balance": float(row["Expected Closing Balance"])
        })

    return {
        "available": True,
        "current_balance": current_balance,
        "forecasts": forecast_results
    }


# Get business profile
@app.get("/business-profile")
def get_business_profile():

    connection = calculator.connect_database()

    try:
        row = connection.execute(
            "SELECT * FROM business_profile WHERE id = 1"
        ).fetchone()

        if not row:
            return {"available": False}

        return {
            "available": True,
            "businessName": row[1],
            "industry": row[2],
            "businessType": row[3],
            "monthlyRevenue": row[4],
            "monthlyExpenses": row[5],
            "businessAge": row[6],
            "financialYear": row[7],
            "currentCash": row[8] if row[8] is not None else 0
        }

    finally:
        connection.close()


# Save or update business profile
@app.put("/business-profile")
def save_business_profile(profile: BusinessProfile):

    connection = calculator.connect_database()

    try:
        connection.execute(
            """
            INSERT OR REPLACE INTO business_profile
            (
                id,
                business_name,
                industry,
                business_type,
                monthly_revenue,
                monthly_expenses,
                business_age,
                financial_year,
                current_cash
            )
            VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                profile.businessName,
                profile.industry,
                profile.businessType,
                profile.monthlyRevenue,
                profile.monthlyExpenses,
                profile.businessAge,
                profile.financialYear,
                profile.currentCash
            )
        )

        connection.commit()

    except Exception:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save business profile"
        )

    finally:
        connection.close()

    return {
        "message": "Business profile saved successfully"
    }


# Delete business profile
@app.delete("/business-profile")
def delete_business_profile():

    connection = calculator.connect_database()

    try:
        connection.execute(
            "DELETE FROM business_profile WHERE id = 1"
        )

        connection.commit()

        return {
            "message": "Business profile deleted successfully"
        }

    except Exception:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete business profile"
        )

    finally:
        connection.close()
