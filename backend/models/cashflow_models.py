from pydantic import BaseModel, Field


class CashFlowRequest(BaseModel):

    opening_cash: float = Field(
        ge=0,
        description="Opening cash balance"
    )

    minimum_balance: float = Field(
        ge=0,
        description="Minimum required cash balance"
    )

class CashFlowSummaryResponse(BaseModel):

    total_income: float
    total_expenses: float
    net_cash_flow: float
    current_balance: float
    total_transactions: int

class CashFlowBaselineResponse(BaseModel):

    opening_cash: float
    expected_inflow: float
    expected_outflow: float
    safe_limit: float
    total_income: float
    total_expenses: float
    net_cash_flow: float

from typing import Any


class CashFlowForecastResponse(BaseModel):

    current_balance: float
    forecasts: dict[str, list[dict[str, Any]]]

class FinancialInsightsResponse(BaseModel):

    trends: dict
    health: dict
    risks: list[str]
    insights: list[str]