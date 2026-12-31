
import { useEffect, useState } from "react";
import PageHeader from "../components/PageHeader";
import { CalendarRange, TrendingUp, TrendingDown, Wallet } from "lucide-react";
import { getCashFlowForecast } from "../utils/api";

export default function Forecast() {
  const [forecast, setForecast] = useState(null);
  const [selectedDays, setSelectedDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchForecast() {
      try {
        const data = await getCashFlowForecast(10000, 0);
        setForecast(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchForecast();
  }, []);

  const forecastData = forecast?.forecasts?.[`${selectedDays}_days`] || [];

  console.log("Forecast API response:", forecast);
  console.log("Selected forecast data:", forecastData);

  const finalForecast = forecastData[forecastData.length - 1];

  const totalIncome = forecastData.reduce(
    (sum, item) => sum + Number(item.forecast_income || 0), 0
  );

  const totalExpenses = forecastData.reduce(
    (sum, item) => sum + Number(item.forecast_expenses || 0), 0
  );

  console.log("Total forecast income:", totalIncome);
  console.log("Total forecast expenses:", totalExpenses);
  console.log("Final forecast:", finalForecast);

  const formatAmount = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2
    })}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cash Flow Forecast"
        description="Explore your projected business cash movement."
        action={
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <CalendarRange size={16} />
            Forecast period
          </div>
        }
      />

      <div className="flex gap-2">
        {[30, 60, 90].map((days) => (
          <button
            key={days}
            onClick={() => setSelectedDays(days)}
            className={`rounded-xl px-5 py-2.5 text-sm font-semibold ${
              selectedDays === days
                ? "bg-ink text-white"
                : "bg-white text-slate-500 border border-slate-200"
            }`}
          >
            {days} Days
          </button>
        ))}
      </div>

      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-400">
          Loading forecast...
        </div>
      ) : error ? (
        <div className="glass-card rounded-2xl p-8 text-center">
          <h2 className="font-bold text-ink">Forecast unavailable</h2>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
        </div>
      ) : forecastData.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center">
          <CalendarRange size={25} className="mx-auto mb-3 text-accent" />
          <h2 className="font-bold text-ink">No forecast data available</h2>
          <p className="mt-2 text-sm text-slate-500">
            Add transaction history to generate your forecast.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="glass-card rounded-2xl p-5">
              <TrendingUp className="mb-3 text-emerald-600" />
              <p className="text-xs text-slate-500">Projected income</p>
              <h2 className="mt-2 text-xl font-extrabold text-ink">
                {formatAmount(totalIncome)}
              </h2>
            </div>

            <div className="glass-card rounded-2xl p-5">
              <TrendingDown className="mb-3 text-rose-500" />
              <p className="text-xs text-slate-500">Projected expenses</p>
              <h2 className="mt-2 text-xl font-extrabold text-ink">
                {formatAmount(totalExpenses)}
              </h2>
            </div>

            <div className="glass-card rounded-2xl p-5">
              <Wallet className="mb-3 text-accent" />
              <p className="text-xs text-slate-500">Projected closing balance</p>
              <h2 className="mt-2 text-xl font-extrabold text-ink">
                {formatAmount(finalForecast?.closing_balance)}
              </h2>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <h2 className="font-bold text-ink">
              {selectedDays}-Day Forecast Details
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Daily projections based on historical averages.
            </p>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Income</th>
                    <th className="p-3">Expenses</th>
                    <th className="p-3">Net Flow</th>
                    <th className="p-3">Closing Balance</th>
                  </tr>
                </thead>

                <tbody>
                  {forecastData.map((item, index) => (
                    <tr key={index} className="border-t border-slate-100">
                      <td className="p-3">{item.date?.slice(0, 10)}</td>
                      <td className="p-3 text-emerald-600">
                        {formatAmount(item.forecast_income)}
                      </td>
                      <td className="p-3 text-rose-500">
                        {formatAmount(item.forecast_expenses)}
                      </td>
                      <td className="p-3">
                        {formatAmount(item.net_cash_flow)}
                      </td>
                      <td className="p-3 font-semibold">
                        {formatAmount(item.closing_balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
