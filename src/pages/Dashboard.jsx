import { ArrowUpRight, CalendarDays, CheckCircle2, CircleAlert, Sparkles } from "lucide-react";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import ChartCard from "../components/ChartCard";
import { cashFlowBars, dashboardStats, recentTransactions } from "../data/mockData";

import { useEffect, useState } from "react";
import {
  getTransactions,
  getCashFlowSummary,
  getMonthlyAnalysis,
  getCashFlowForecast,
  getUnusualSpending
} from "../utils/api";

export default function Dashboard() {

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [monthlyData, setMonthlyData] = useState([]);
  const [forecast, setForecast] = useState(null);
  const [forecastLoading, setForecastLoading] = useState(true);
  const [unusualSpending, setUnusualSpending] = useState([]);
const [unusualSpendingLoading, setUnusualSpendingLoading] = useState(true);

  const liveDashboardStats = [
  {
    title: "Current Cash Balance",
    value: `₹${Number(summary?.current_balance ?? 10000).toLocaleString("en-IN")}`,
    change: "Live data",
    helper: "including opening balance",
    tone: "positive",
    icon: "wallet",
  },
  {
    title: "Total Income",
    value: `₹${Number(summary?.total_income ?? 0).toLocaleString("en-IN")}`,
    change: "Live data",
    helper: "total recorded income",
    tone: "positive",
    icon: "trending-up",
  },
  {
    title: "Total Expenses",
    value: `₹${Number(summary?.total_expenses ?? 0).toLocaleString("en-IN")}`,
    change: "Live data",
    helper: "total recorded expenses",
    tone: "neutral",
    icon: "receipt",
  },
  {
    title: "Total Transactions",
    value: String(summary?.total_transactions ?? 0),
    change: "Live data",
    helper: "records in database",
    tone: "warning",
    icon: "clock",
  },
];

  useEffect(() => {
    async function fetchTransactions() {
        try {
            const data = await getTransactions();
            setTransactions(data.transactions);
            const summaryData = await getCashFlowSummary(10000);
            setSummary(summaryData);
            const monthlyResponse = await getMonthlyAnalysis();
            setMonthlyData(monthlyResponse.monthly_data);
            const forecastResponse = await getCashFlowForecast(10000, 0);
            setForecast(forecastResponse);
            const unusualResponse = await getUnusualSpending();
            setUnusualSpending(unusualResponse.unusual_transactions);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
            setSummaryLoading(false);
            setForecastLoading(false);
            setUnusualSpendingLoading(false);
        }
    }

    fetchTransactions();
}, []);

  return (
    <>
      <PageHeader title="Good morning, Aarav 👋" description="Here’s what’s happening with your business cash flow today."
        action={<button className="inline-flex items-center gap-2 rounded-xl border border-white bg-white/75 px-3 py-2.5 text-[11px] font-semibold text-slate-600 shadow-sm"><CalendarDays size={14} /> Last 6 months</button>} />

      <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {liveDashboardStats.map((stat) => <StatCard key={stat.title} {...stat} />)}
      </section>

      <section className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-[1.65fr_1fr]">
        <ChartCard title="Cash flow overview" subtitle="Income and expenses · July – December 2026" data={monthlyData.map((item) => ({
          month: item.month,
          income: item.income,
          expense: item.expense
        }))} />
        <div className="glass-card flex flex-col rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between"><h2 className="font-['Manrope'] text-sm font-extrabold">Cash flow status</h2><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-bold text-emerald-700">DEMO STATUS</span></div>
          <div className="my-5 flex items-center gap-4 rounded-2xl bg-gradient-to-br from-[#e6f2ec] to-[#f1f5f8] p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm"><CheckCircle2 size={24} /></div>
            <div><p className="text-sm font-extrabold text-ink">Healthy outlook</p><p className="mt-1 text-[10px] leading-4 text-slate-500">Demo status based on sample figures.</p></div>
          </div>
          <div className="space-y-4">
            <div><div className="mb-1.5 flex justify-between text-[11px]"><span className="font-semibold text-slate-500">Expected inflow coverage</span><b className="text-ink">78%</b></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 w-[78%] rounded-full bg-ink" /></div></div>
            <div><div className="mb-1.5 flex justify-between text-[11px]"><span className="font-semibold text-slate-500">Expense coverage</span><b className="text-ink">64%</b></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 w-[64%] rounded-full bg-[#e9a184]" /></div></div>
          </div>
          <div className="mt-auto flex items-start gap-2 border-t border-slate-100 pt-4 mt-5"><Sparkles size={15} className="mt-0.5 shrink-0 text-accent" /><p className="text-[10px] leading-4 text-slate-500">AI-generated insights will be connected in a later stage. This panel currently uses placeholder content.</p></div>
        </div>
      </section>

      <section className="glass-card mb-6 overflow-hidden rounded-2xl">

        <div className="flex items-center justify-between px-5 py-5 sm:px-6">
          <div>
            <h2 className="font-['Manrope'] text-sm font-extrabold">
              Unusual Spending Alerts
            </h2>
            <p className="mt-1 text-[10px] text-slate-400">
              Expenses that are significantly higher than historical spending
            </p>
          </div>

          <span className="rounded-full bg-orange-50 px-3 py-1 text-[10px] font-bold text-orange-700">
            {unusualSpending.length} Alerts
          </span>
        </div>

        <div className="px-5 pb-5 sm:px-6">

          {unusualSpendingLoading ? (
            <p className="py-5 text-center text-sm text-slate-400">
              Checking unusual expenses...
            </p>
          ) : unusualSpending.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 size={18} />
                No unusual spending detected!
              </div>
              <p className="mt-1 text-xs">
                Your recorded expenses are within their historical spending patterns.
              </p>
            </div>
          ) : (
            <div className="space-y-3">

              {unusualSpending.map((item, index) => (
                <div
                  key={`${item.date}-${item.category}-${index}`}
                  className="flex flex-col gap-3 rounded-xl border border-orange-100 bg-orange-50/50 p-4 sm:flex-row sm:items-center sm:justify-between"
                >

                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-orange-100 p-2 text-orange-600">
                      <CircleAlert size={20} />
                    </div>

                    <div>
                      <p className="text-sm font-extrabold text-ink">
                        {item.category}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-500">
                        {item.message}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        Date: {item.date}
                      </p>
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-lg font-extrabold text-orange-700">
                      ₹{Number(item.amount).toLocaleString("en-IN")}
                    </p>

                    <p className="text-[10px] text-slate-500">
                      Historical median: ₹
                      {Number(item.historical_median).toLocaleString("en-IN")}
                    </p>
                  </div>

                </div>
              ))}

            </div>
          )}

        </div>
      </section>

      <section className="glass-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-6">
          <div><h2 className="font-['Manrope'] text-sm font-extrabold">Recent transactions</h2><p className="mt-1 text-[10px] text-slate-400">A preview of your latest business activity</p></div>
          <a href="/transactions" className="inline-flex items-center gap-1 text-[11px] font-bold text-accent hover:underline">View all <ArrowUpRight size={13} /></a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead><tr className="border-y border-slate-100 bg-slate-50/60 text-[9px] uppercase tracking-wider text-slate-400"><th className="px-6 py-3 font-bold">Transaction</th><th className="px-4 py-3 font-bold">Category</th><th className="px-4 py-3 font-bold">Date</th><th className="px-4 py-3 font-bold">Amount</th><th className="px-6 py-3 font-bold">Status</th></tr></thead>
            {/* <tbody>{recentTransactions.slice(0, 4).map((tx) => <tr key={tx.id} className="border-b border-slate-100/80 last:border-0 text-[11px]"><td className="px-6 py-4"><p className="font-bold text-ink">{tx.name}</p><p className="mt-0.5 text-[9px] text-slate-400">{tx.id}</p></td><td className="px-4 py-4 text-slate-500">{tx.category}</td><td className="px-4 py-4 text-slate-500">{tx.date}</td><td className={`px-4 py-4 font-bold ${tx.amount.startsWith("+") ? "text-emerald-700" : "text-ink"}`}>{tx.amount}</td><td className="px-6 py-4"><span className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${tx.status === "Received" ? "bg-emerald-50 text-emerald-700" : tx.status === "Pending" ? "bg-orange-50 text-orange-700" : "bg-slate-100 text-slate-500"}`}>{tx.status}</span></td></tr>)}</tbody> */}
    <tbody>
      {loading ? (
        <tr>
          <td colSpan="5" className="px-6 py-6 text-center text-slate-400">
            Loading transactions...
          </td>
        </tr>
      ) : error ? (
        <tr>
          <td colSpan="5" className="px-6 py-6 text-center text-red-500">
            {error}
          </td>
        </tr>
      ) : transactions.length === 0 ? (
        <tr>
          <td colSpan="5" className="px-6 py-6 text-center text-slate-400">
            No transactions available.
          </td>
        </tr>
      ) : (
        transactions.slice(-4).reverse().map((tx) => (
          <tr
            key={tx.id}
            className="border-b border-slate-100/80 last:border-0 text-[11px]"
          >
            <td className="px-6 py-4">
              <p className="font-bold text-ink">{tx.category}</p>
              <p className="mt-0.5 text-[9px] text-slate-400">
                ID: {tx.id}
              </p>
            </td>

            <td className="px-4 py-4 text-slate-500">
              {tx.category}
            </td>

            <td className="px-4 py-4 text-slate-500">
              {tx.date}
            </td>

            <td className={`px-4 py-4 font-bold ${
              tx.type.toLowerCase() === "income"
                ? "text-emerald-700"
                : "text-ink"
            }`}>
              {tx.type.toLowerCase() === "income" ? "+" : "-"}
              ₹{Number(tx.amount).toLocaleString("en-IN")}
            </td>

            <td className="px-6 py-4">
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-bold text-emerald-700">
                Recorded
              </span>
            </td>
          </tr>
        ))
      )}
    </tbody>
          </table>
        </div>
        <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-3 text-[9px] text-slate-400"><CircleAlert size={12} /> All figures and transactions shown are fictional placeholder data for UI development.</div>
      </section>
    </>
  );
}