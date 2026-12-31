const API_BASE_URL = "http://127.0.0.1:8000";


async function apiRequest(endpoint) {

    try {

        const response = await fetch(
            `${API_BASE_URL}${endpoint}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || "API request failed"
            );
        }

        return data;

    } catch (error) {

        console.error("API Error:", error.message);

        throw error;
    }
}


// Get all transactions
export async function getTransactions() {

    return apiRequest(
        "/api/cashflow/transactions"
    );
}


// Get cash flow summary
export async function getCashFlowSummary(
    openingCash
) {

    return apiRequest(
        `/api/cashflow/summary?opening_cash=${openingCash}`
    );
}


// Get simulator baseline
export async function getCashFlowBaseline(
    openingCash,
    minimumBalance
) {

    return apiRequest(
        `/api/cashflow/baseline?opening_cash=${openingCash}&minimum_balance=${minimumBalance}`
    );
}


// Get financial forecast
export async function getCashFlowForecast(
    openingCash,
    minimumBalance
) {

    return apiRequest(
        `/api/cashflow/forecast?opening_cash=${openingCash}&minimum_balance=${minimumBalance}`
    );
}


// Get financial insights
export async function getFinancialInsights(
    openingCash,
    minimumBalance
) {

    return apiRequest(
        `/api/cashflow/insights?opening_cash=${openingCash}&minimum_balance=${minimumBalance}`
    );
}

export async function getMonthlyAnalysis() {
  return apiRequest("/api/cashflow/monthly-analysis");
}