
from datetime import date, timedelta


def load_demo_transactions(connection, user_id):

    # Check for existing demo data belonging to this user
    existing = connection.execute(
        """
        SELECT COUNT(*)
        FROM transactions
        WHERE description LIKE 'CashGuard Demo%'
        AND user_id = ?
        """,
        (user_id,)
    ).fetchone()[0]

    if existing > 0:
        return False

    today = date.today()

    demo_transactions = [
        (0, "Product Sales", "income", 12000, "CashGuard Demo - Daily sales", "Received"),
        (1, "Rent", "expense", 5000, "CashGuard Demo - Shop rent", "Paid"),
        (2, "Product Sales", "income", 8500, "CashGuard Demo - Online sales", "Received"),
        (3, "Inventory", "expense", 4000, "CashGuard Demo - Stock purchase", "Paid"),
        (4, "Services", "income", 6500, "CashGuard Demo - Service income", "Received"),
        (5, "Utilities", "expense", 1500, "CashGuard Demo - Electricity bill", "Paid"),
        (7, "Product Sales", "income", 10000, "CashGuard Demo - Customer sales", "Received"),
        (9, "Marketing", "expense", 2500, "CashGuard Demo - Advertising", "Paid"),
        (12, "Product Sales", "income", 9000, "CashGuard Demo - Retail sales", "Received"),
        (15, "Inventory", "expense", 3500, "CashGuard Demo - Raw materials", "Paid"),
        (20, "Services", "income", 7000, "CashGuard Demo - Service payment", "Received"),
        (25, "Utilities", "expense", 1800, "CashGuard Demo - Utility charges", "Paid"),
    ]

    for days_ago, category, transaction_type, amount, description, status in demo_transactions:

        transaction_date = (today - timedelta(days=days_ago)).isoformat()

        connection.execute(
            """
            INSERT INTO transactions
            (date, category, type, amount, description, status, user_id)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                transaction_date,
                category,
                transaction_type,
                amount,
                description,
                status,
                user_id
            )
        )

    connection.commit()

    return True
