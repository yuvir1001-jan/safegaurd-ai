from fastapi import FastAPI
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from backend.routes.cashflow import router as cashflow_router
from backend.routes.transactions import router as transactions_router
from backend.calculator import (
    connect_database,
    get_database_transactions,
    create_transactions_table,
    get_transactions_for_calculation,
    filter_transactions,
    calculate_pandas_totals,
    calculate_average_daily_values
)

app = FastAPI(
    title="CashGuard AI API",
    description="Backend API for CashGuard AI",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(cashflow_router)
app.include_router(transactions_router)

@app.on_event("startup")
def setup_database():
    connection = connect_database()
    try:
        create_transactions_table(connection)
    finally:
        connection.close()

@app.get("/")
def home():
    return {

        "message": "CashGaurd AI backend is running."
    }

@app.get("/health")
def health_checkL():
    return {
        "status": "healthy",
        "application": "CashGaurd AI"
    }

@app.get("/api/database-status")
def database_status():

    connection = connect_database()
    try:
        transactions = get_database_transactions(connection)
        return {
            "database": "connected",
            "total_transactions": len(transactions)
        }
    finally:
        connection.close()

