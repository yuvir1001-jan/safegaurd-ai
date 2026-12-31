
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import calculator
import pandas as pd
import io
import os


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


# Create database and update existing table
def setup_database():
    connection = calculator.connect_database()
    calculator.create_transactions_table(connection)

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

    connection.commit()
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

    rows = connection.execute(
        """
        SELECT id, date, category, type, amount,
               description, status
        FROM transactions
        ORDER BY id DESC
        """
    ).fetchall()

    connection.close()

    return [format_transaction(row) for row in rows]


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

    connection.close()

    return format_transaction(row)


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

    cursor = connection.execute(
        "DELETE FROM transactions WHERE id = ?",
        (database_id,)
    )

    connection.commit()
    deleted = cursor.rowcount
    connection.close()

    if deleted == 0:
        raise HTTPException(
            status_code=404,
            detail="Transaction not found"
        )

    return {"message": "Transaction deleted successfully"}


# Upload CSV or Excel file
@app.post("/transactions/upload")
async def upload_transactions(file: UploadFile = File(...)):

    filename = file.filename.lower()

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
            df = pd.read_excel(io.BytesIO(contents), engine="openpyxl")

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Unable to read file. Please check the file format."
        )

    # Standardize column names
    df.columns = df.columns.str.strip().str.lower()

    required_columns = [
        "date", "category", "type", "amount"
    ]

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

    for index, row in df.iterrows():

        try:
            transaction_type = str(row["type"]).strip().lower()
            category = str(row["category"]).strip()

            amount = pd.to_numeric(
                row["amount"], errors="coerce"
            )

            date_value = pd.to_datetime(
                row["date"], dayfirst=True, errors="coerce"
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

            # Skip duplicate transactions
            existing = connection.execute(
                """
                SELECT id FROM transactions
                WHERE date = ? AND category = ?
                AND type = ? AND amount = ?
                """,
                (date, category, transaction_type, float(amount))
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
                    date,
                    category,
                    transaction_type,
                    float(amount),
                    description,
                    status
                )
            )

            imported += 1

        except Exception as error:
            errors.append(
                f"Row {index + 2}: {str(error)}"
            )

    connection.commit()
    connection.close()

    return {
        "message": "File processing completed",
        "imported": imported,
        "skipped_duplicates": skipped,
        "failed": len(errors),
        "errors": errors
    }

