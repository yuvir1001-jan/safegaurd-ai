
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import calculator


app = FastAPI(title="CashGuard AI API")


# Allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Create database and update existing table if needed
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
