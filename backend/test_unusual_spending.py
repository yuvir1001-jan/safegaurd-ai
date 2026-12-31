print("Test file is running...")
import pandas as pd
from calculator import detect_unusual_spending

data = {
    "date": [
        "2026-12-01",
        "2026-12-05",
        "2026-12-10",
        "2026-12-15",
        "2026-12-20"
    ],
    "category": [
        "Marketing",
        "Marketing",
        "Marketing",
        "Marketing",
        "Marketing"
    ],
    "type": [
        "expense",
        "expense",
        "expense",
        "expense",
        "expense"
    ],
    "amount": [
        2000,
        2200,
        1800,
        2500,
        8000
    ]
}

df = pd.DataFrame(data)

result = detect_unusual_spending(df)

print("\nUnusual Spending Report:")
print(result)