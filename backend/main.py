
from fastapi import FastAPI, HTTPException, UploadFile, File, Depends
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import io

from backend.routes.cashflow import router as cashflow_router
from backend.routes.transactions import router as transactions_router
from backend.routes.auth import router as auth_router
from backend.auth import get_current_user

from backend.routes.payments import router as payments_router
from backend.routes.credit_assessment import router as credit_assessment_router
from backend.calculator import (
    connect_database,
    get_database_transactions,
    create_transactions_table,
    create_users_table
)

app = FastAPI(
    title="CashGuard AI API",
    description="Backend API for CashGuard AI",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(cashflow_router)
app.include_router(transactions_router)
app.include_router(auth_router)
app.include_router(payments_router)
app.include_router(credit_assessment_router)

@app.on_event("startup")
def setup_database():
    connection = connect_database()

    try:
        create_users_table(connection)
        create_transactions_table(connection)

        columns = [
            row[1]
            for row in connection.execute(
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

        if "user_id" not in columns:
            connection.execute(
                "ALTER TABLE transactions ADD COLUMN user_id INTEGER REFERENCES users(id)"
            )

        connection.commit()

    finally:
        connection.close()


@app.get("/")
def home():
    return {"message": "CashGuard AI API is running"}


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "CashGuard AI"
    }


@app.get("/api/database-status")
def database_status(
    current_user: dict = Depends(get_current_user)
):
    connection = connect_database()

    try:
        transactions = get_database_transactions(
            connection,
            current_user["id"]
        )

        return {
            "database": "connected",
            "total_transactions": len(transactions)
        }

    finally:
        connection.close()


@app.post("/transactions/upload")
async def upload_transactions(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    filename = (file.filename or "").lower()

    if not (
        filename.endswith(".csv")
        or filename.endswith(".xlsx")
    ):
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

    connection = connect_database()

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

                date = date_value.strftime("%Y-%m-%d")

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
                    WHERE date = ?
                    AND category = ?
                    AND type = ?
                    AND amount = ?
                    AND user_id = ?
                    """,
                    (
                        date,
                        category,
                        transaction_type,
                        float(amount),
                        current_user["id"]
                    )
                ).fetchone()

                if existing:
                    skipped += 1
                    continue

                connection.execute(
                    """
                    INSERT INTO transactions
                    (date, category, type, amount, description, status, user_id)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        date,
                        category,
                        transaction_type,
                        float(amount),
                        description,
                        status,
                        current_user["id"]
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
