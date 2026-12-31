from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from backend.calculator import connect_database
from backend.demo_data import load_demo_transactions

router = APIRouter(prefix="/transactions", tags=["Transactions"])


class Transaction(BaseModel):
    type: str
    amount: float = Field(gt=0)
    category: str
    date: str
    description: str = ""
    status: str = "Pending"


@router.get("")
def get_transactions():
    connection = connect_database()
    try:
        rows = connection.execute(
            """SELECT id, date, category, type, amount,
                      description, status
               FROM transactions ORDER BY id DESC"""
        ).fetchall()

        return [
            {
                "id": f"CG-{1049 + row[0]}",
                "type": row[3],
                "amount": row[4],
                "date": row[1],
                "category": row[2],
                "description": row[5] or "",
                "status": row[6] or "Pending"
            }
            for row in rows
        ]
    finally:
        connection.close()


@router.post("")
def add_transaction(transaction: Transaction):
    if transaction.type not in ["income", "expense"]:
        raise HTTPException(400, "Invalid transaction type")

    if transaction.status not in ["Pending", "Received", "Paid"]:
        raise HTTPException(400, "Invalid transaction status")

    connection = connect_database()
    try:
        cursor = connection.execute(
            """INSERT INTO transactions
               (date, category, type, amount, description, status)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (
                transaction.date,
                transaction.category,
                transaction.type,
                transaction.amount,
                transaction.description,
                transaction.status
            )
        )
        connection.commit()

        return {"message": "Transaction saved", "id": cursor.lastrowid}
    finally:
        connection.close()


@router.delete("/{transaction_id}")
def delete_transaction(transaction_id: str):
    if not transaction_id.startswith("CG-"):
        raise HTTPException(400, "Invalid transaction ID")

    try:
        database_id = int(transaction_id[3:]) - 1049
    except ValueError:
        raise HTTPException(400, "Invalid transaction ID")

    connection = connect_database()
    try:
        cursor = connection.execute(
            "DELETE FROM transactions WHERE id = ?",
            (database_id,)
        )
        connection.commit()

        if cursor.rowcount == 0:
            raise HTTPException(404, "Transaction not found")

        return {"message": "Transaction deleted"}
    finally:
        connection.close()

@router.put("/{transaction_id}")
def update_transaction(transaction_id: str, transaction: Transaction):

    if not transaction_id.startswith("CG-"):
        raise HTTPException(400, "Invalid transaction ID")

    try:
        database_id = int(transaction_id[3:]) - 1049
    except ValueError:
        raise HTTPException(400, "Invalid transaction ID")

    if transaction.type not in ["income", "expense"]:
        raise HTTPException(400, "Invalid transaction type")

    if transaction.status not in ["Pending", "Received", "Paid"]:
        raise HTTPException(400, "Invalid transaction status")

    connection = connect_database()

    try:
        cursor = connection.execute(
            """
            UPDATE transactions
            SET date = ?,
                category = ?,
                type = ?,
                amount = ?,
                description = ?,
                status = ?
            WHERE id = ?
            """,
            (
                transaction.date,
                transaction.category,
                transaction.type,
                transaction.amount,
                transaction.description,
                transaction.status,
                database_id
            )
        )

        connection.commit()

        if cursor.rowcount == 0:
            raise HTTPException(404, "Transaction not found")

        return {
            "message": "Transaction updated successfully",
            "id": transaction_id
        }

    finally:
        connection.close()

@router.post("/demo-data")
def add_demo_data():
    connection = connect_database()

    try:
        loaded = load_demo_transactions(connection)

        if not loaded:
            return {
                "message": "Demo data already exists.",
                "loaded": False
            }

        return {
            "message": "Demo transactions loaded successfully!",
            "loaded": True
        }

    finally:
        connection.close()