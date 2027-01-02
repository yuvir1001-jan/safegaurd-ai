
from datetime import datetime, date, timedelta
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from backend.calculator import connect_database

router = APIRouter(prefix="/payments", tags=["Payments"])


class Payment(BaseModel):
    type: str
    name: str
    invoice: str = ""
    amount: float = Field(gt=0)
    dueDate: str
    description: str = ""


def today_ist():
    return datetime.now(ZoneInfo("Asia/Kolkata")).date().isoformat()


def ensure_payments_table(connection):
    connection.execute("""
        CREATE TABLE IF NOT EXISTS payments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            type TEXT NOT NULL,
            name TEXT NOT NULL,
            invoice TEXT DEFAULT '',
            amount REAL NOT NULL,
            due_date TEXT NOT NULL,
            description TEXT DEFAULT '',
            status TEXT NOT NULL DEFAULT 'Pending',
            completed_date TEXT,
            transaction_id INTEGER,
            is_demo INTEGER NOT NULL DEFAULT 0
        )
    """)

    # Existing database migration
    columns = [
        row[1]
        for row in connection.execute(
            "PRAGMA table_info(payments)"
        ).fetchall()
    ]

    if "is_demo" not in columns:
        connection.execute("""
            ALTER TABLE payments
            ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 0
        """)

    connection.commit()


def payment_response(row):
    return {
        "id": row[0],
        "type": row[1],
        "name": row[2],
        "invoice": row[3] or "",
        "amount": row[4],
        "dueDate": row[5],
        "description": row[6] or "",
        "status": row[7],
        "completedDate": row[8],
        "isDemo": bool(row[9]),
    }


def sync_transaction(connection, payment_id):
    payment = connection.execute(
        """
        SELECT type, name, invoice, amount, due_date,
               description, status, completed_date,
               transaction_id, is_demo
        FROM payments WHERE id = ?
        """,
        (payment_id,)
    ).fetchone()

    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found.")

    (
        payment_type, name, invoice, amount, due_date,
        description, status, completed_date, transaction_id,
        is_demo
    ) = payment

    # Demo payments must never create real transactions
    if is_demo:
        return

    is_completed = (
        (payment_type == "customer" and status == "Received")
        or (payment_type == "supplier" and status == "Paid")
    )

    if not is_completed:
        if transaction_id is not None:
            connection.execute(
                "DELETE FROM transactions WHERE id = ?",
                (transaction_id,)
            )

        connection.execute(
            """
            UPDATE payments
            SET transaction_id = NULL, completed_date = NULL
            WHERE id = ?
            """,
            (payment_id,)
        )
        return

    transaction_type = (
        "income" if payment_type == "customer" else "expense"
    )

    completion_date = completed_date or today_ist()

    transaction_description = name

    if invoice:
        transaction_description += f" | Invoice: {invoice}"

    if description:
        transaction_description += f" | {description}"

    if transaction_id is None:
        cursor = connection.execute(
            """
            INSERT INTO transactions
            (date, category, type, amount, description, status)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                completion_date,
                "Customer Payment" if payment_type == "customer"
                else "Supplier Payment",
                transaction_type,
                amount,
                transaction_description,
                status
            )
        )

        connection.execute(
            """
            UPDATE payments
            SET transaction_id = ?, completed_date = ?
            WHERE id = ?
            """,
            (cursor.lastrowid, completion_date, payment_id)
        )

    else:
        connection.execute(
            """
            UPDATE transactions
            SET date = ?, category = ?, type = ?,
                amount = ?, description = ?, status = ?
            WHERE id = ?
            """,
            (
                completion_date,
                "Customer Payment" if payment_type == "customer"
                else "Supplier Payment",
                transaction_type,
                amount,
                transaction_description,
                status,
                transaction_id
            )
        )

        connection.execute(
            """
            UPDATE payments SET completed_date = ?
            WHERE id = ?
            """,
            (completion_date, payment_id)
        )


@router.post("/demo")
def load_demo_payments():
    connection = connect_database()

    try:
        ensure_payments_table(connection)

        existing = connection.execute(
            """
            SELECT COUNT(*)
            FROM payments
            WHERE is_demo = 1
            """
        ).fetchone()[0]

        if existing > 0:
            return {
                "message": "Demo payments already exist. No duplicates added.",
                "added": False
            }

        today = date.fromisoformat(today_ist())

        demo_payments = [
            # Customer payments
            (
                "customer", "Rahul Sharma", "INV-C001",
                12000, 2, "Product sales payment",
                "Pending"
            ),
            (
                "customer", "Priya Enterprises", "INV-C002",
                8500, 1, "Online order payment",
                "Received"
            ),
            (
                "customer", "Amit Traders", "INV-C003",
                15000, 5, "Wholesale sales",
                "Pending"
            ),
            (
                "customer", "Neha Stores", "INV-C004",
                6500, 3, "Service payment",
                "Received"
            ),
            (
                "customer", "Rohit Kumar", "INV-C005",
                9500, 7, "Retail sales",
                "Pending"
            ),

            # Supplier payments
            (
                "supplier", "ABC Suppliers", "SUP-001",
                5000, 2, "Inventory purchase",
                "Pending"
            ),
            (
                "supplier", "City Distributors", "SUP-002",
                4000, 1, "Stock purchase",
                "Paid"
            ),
            (
                "supplier", "Fresh Materials", "SUP-003",
                7500, 5, "Raw materials",
                "Pending"
            ),
            (
                "supplier", "Power Utilities", "SUP-004",
                1800, 3, "Electricity bill",
                "Paid"
            ),
            (
                "supplier", "Marketing Agency", "SUP-005",
                2500, 8, "Advertising services",
                "Pending"
            ),
        ]

        for (
            payment_type, name, invoice, amount,
            days_ahead, description, status
        ) in demo_payments:

            due_date = (
                today + timedelta(days=days_ahead)
            ).isoformat()

            connection.execute(
                """
                INSERT INTO payments
                (
                    type, name, invoice, amount, due_date,
                    description, status, is_demo
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, 1)
                """,
                (
                    payment_type,
                    name,
                    invoice,
                    amount,
                    due_date,
                    description,
                    status
                )
            )

        connection.commit()

        return {
            "message": "Demo payments loaded successfully!",
            "added": True,
            "count": len(demo_payments)
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


@router.get("")
def get_payments():
    connection = connect_database()

    try:
        ensure_payments_table(connection)

        rows = connection.execute(
            """
            SELECT id, type, name, invoice, amount, due_date,
                   description, status, completed_date, is_demo
            FROM payments
            ORDER BY id DESC
            """
        ).fetchall()

        return [payment_response(row) for row in rows]

    finally:
        connection.close()


@router.post("")
def add_payment(payment: Payment):
    if payment.type not in ("customer", "supplier"):
        raise HTTPException(
            status_code=400,
            detail="Invalid payment type."
        )

    if not payment.name.strip():
        raise HTTPException(
            status_code=400,
            detail="Name is required."
        )

    connection = connect_database()

    try:
        ensure_payments_table(connection)

        cursor = connection.execute(
            """
            INSERT INTO payments
            (type, name, invoice, amount, due_date, description, status)
            VALUES (?, ?, ?, ?, ?, ?, 'Pending')
            """,
            (
                payment.type,
                payment.name.strip(),
                payment.invoice.strip(),
                payment.amount,
                payment.dueDate,
                payment.description.strip()
            )
        )

        connection.commit()

        return {
            "message": "Payment added successfully.",
            "id": cursor.lastrowid
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


@router.put("/{payment_id}")
def update_payment(payment_id: int, payment: Payment):
    if payment.type not in ("customer", "supplier"):
        raise HTTPException(
            status_code=400,
            detail="Invalid payment type."
        )

    connection = connect_database()

    try:
        ensure_payments_table(connection)

        existing = connection.execute(
            """
            SELECT id, status, is_demo
            FROM payments WHERE id = ?
            """,
            (payment_id,)
        ).fetchone()

        if not existing:
            raise HTTPException(
                status_code=404,
                detail="Payment not found."
            )

        # Prevent changing a completed payment to an incompatible type
        old_status = existing[1]

        if (
            (old_status == "Received" and payment.type != "customer")
            or (old_status == "Paid" and payment.type != "supplier")
        ):
            raise HTTPException(
                status_code=400,
                detail="Payment type cannot be changed for this completed payment."
            )

        connection.execute(
            """
            UPDATE payments
            SET type = ?, name = ?, invoice = ?, amount = ?,
                due_date = ?, description = ?
            WHERE id = ?
            """,
            (
                payment.type,
                payment.name.strip(),
                payment.invoice.strip(),
                payment.amount,
                payment.dueDate,
                payment.description.strip(),
                payment_id
            )
        )

        sync_transaction(connection, payment_id)
        connection.commit()

        return {"message": "Payment updated successfully."}

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


@router.patch("/{payment_id}/status")
def update_payment_status(payment_id: int, payload: dict):
    status = payload.get("status")

    connection = connect_database()

    try:
        ensure_payments_table(connection)

        existing = connection.execute(
            """
            SELECT type, status
            FROM payments WHERE id = ?
            """,
            (payment_id,)
        ).fetchone()

        if not existing:
            raise HTTPException(
                status_code=404,
                detail="Payment not found."
            )

        payment_type, old_status = existing

        allowed_statuses = (
            ("Pending", "Received")
            if payment_type == "customer"
            else ("Pending", "Paid")
        )

        if status not in allowed_statuses:
            raise HTTPException(
                status_code=400,
                detail="Invalid payment status."
            )

        connection.execute(
            "UPDATE payments SET status = ? WHERE id = ?",
            (status, payment_id)
        )

        sync_transaction(connection, payment_id)
        connection.commit()

        return {
            "message": "Payment status updated successfully."
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


@router.delete("/{payment_id}")
def delete_payment(payment_id: int):
    connection = connect_database()

    try:
        ensure_payments_table(connection)

        payment = connection.execute(
            "SELECT transaction_id FROM payments WHERE id = ?",
            (payment_id,)
        ).fetchone()

        if not payment:
            raise HTTPException(
                status_code=404,
                detail="Payment not found."
            )

        if payment[0] is not None:
            connection.execute(
                "DELETE FROM transactions WHERE id = ?",
                (payment[0],)
            )

        connection.execute(
            "DELETE FROM payments WHERE id = ?",
            (payment_id,)
        )

        connection.commit()

        return {
            "message": "Payment deleted successfully."
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()
