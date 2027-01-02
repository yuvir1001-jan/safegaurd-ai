import pandas as pd
import calculator
from calculator import calculate_running_balance

print(calculator.__file__)

df = pd.DataFrame({
    "date": pd.to_datetime([
        "2026-12-01",
        "2026-12-03",
        "2026-12-07"
    ]),
    "type": ["income", "expense", "income"],
    "amount": [5000, 1000, 2000]
})

result = calculate_running_balance(df, 10000)

print(result)
