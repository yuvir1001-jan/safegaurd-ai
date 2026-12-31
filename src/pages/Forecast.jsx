
import { useEffect, useState } from "react";
import PageHeader from "../components/PageHeader";
import ChartCard from "../components/ChartCard";
import { CalendarRange, Sparkles, TrendingUp } from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

function formatCurrency(amount) {
  return `₹${Number(amount).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

export default function Forecast() {
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchForecast() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/forecast`);

        if (!response.ok) {
          throw new Error("Unable to load forecast.");
        }

        const data = await response.json();
        setForecastData(data);
      } catch (err) {
        setError(
          "Could not load forecast. Please check the backend server."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchForecast();
  }, []);

  const forecasts = forecastData?.forecasts || [];

  const chartData = forecasts.map((item) => ({
    month: item.period.replace(" Days", "D"),
    income: item.expected_income,
    expense: item.expected_expenses,
  }));

  return (
    <>
      <PageHeader
        title="Cash flow forecast"
        description="A future view of expected cash movement based on historical transactions."
        action={
          <button className="inline-flex items-center gap-2 rounded-xl border border-white bg-white/80 px-3 py-2.5 text-[11px] font-semibold text-slate-600">
            <CalendarRange size={14} />
            30 / 60 / 90 days
          </button>
        }
      />

      {loading && (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-500">
          Calculating cash flow forecast...
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {!loading && forecastData && !forecastData.available && (
        <div className="glass-card rounded-2xl p-8 text-center">
          <Sparkles size={28} className="mx-auto mb-3 text-accent" />
          <h2 className="font-bold text-ink">
            No forecast available
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Add some income and expense transactions first.
          </p>
        </div>
      )}

      {!loading && forecastData?.available && (
        <>
          {/* Current balance */}
          <section className="glass-card mb-6 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf1fa] text-ink">
                <TrendingUp size={21} />
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Current calculated balance
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-ink">
                  {formatCurrency(forecastData.current_balance)}
                </h2>
              </div>
            </div>
          </section>

          {/* Forecast chart */}
          <div className="mb-6">
            <ChartCard
              title="Forecasted cash-flow trend"
              subtitle="Expected income and expenses · 30, 60 and 90 days"
              data={chartData}
            />
          </div>

          {/* Forecast highlights */}
          <section className="glass-card rounded-2xl p-5 sm:p-6">
            <div className="mb-5 flex items-center gap-2">
              <Sparkles size={17} className="text-accent" />
              <h2 className="font-['Manrope'] text-sm font-extrabold">
                Forecast highlights
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {forecasts.map((item) => (
                <div
                  key={item.period}
                  className="rounded-xl border border-slate-100 bg-white/70 p-4"
                >
                  <p className="text-xs font-bold text-slate-500">
                    {item.period} outlook
                  </p>

                  <p className="mt-3 text-lg font-extrabold text-ink">
                    {formatCurrency(item.closing_balance)}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Expected closing balance
                  </p>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500">
                        Expected income
                      </span>
                      <b className="text-emerald-700">
                        {formatCurrency(item.expected_income)}
                      </b>
                    </div>

                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500">
                        Expected expenses
                      </span>
                      <b className="text-ink">
                        {formatCurrency(item.expected_expenses)}
                      </b>
                    </div>

                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500">
                        Net cash flow
                      </span>
                      <b className="text-ink">
                        {formatCurrency(item.net_cash_flow)}
                      </b>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-5 border-t border-slate-100 pt-4 text-[10px] leading-4 text-slate-400">
              Forecasts are estimates based on historical daily averages
              and moving averages. They are not guaranteed future results.
            </p>
          </section>
        </>
      )}
    </>
  );
}
