

import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Sparkles,
} from "lucide-react";

import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import ChartCard from "../components/ChartCard";

const API_URL = "http://127.0.0.1:8000";

function formatCurrency(amount) {
  return `₹${Number(amount).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function getLastSixMonths() {
  const months = [];

  for (let i = 5; i >= 0; i--) {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - i);

    months.push({
      month: date.toLocaleString("en-IN", { month: "short" }),
      year: date.getFullYear(),
      income: 0,
      expense: 0,
    });
  }

  return months;
}

export default function Dashboard() {
  const [transactions, setTransactions] = useState([]);
  const [payments, setPayments] = useState([]);
  const [currentCash, setCurrentCash] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch dashboard data and business profile
  useEffect(() => {
    async function fetchDashboardData() {
      try {
        setLoading(true);
        setError("");

        const [
          transactionResponse,
          paymentResponse,
          profileResponse,
        ] = await Promise.all([
          fetch(`${API_URL}/transactions`),
          fetch(`${API_URL}/payments`),
          fetch(`${API_URL}/business-profile`),
        ]);

        if (
          !transactionResponse.ok ||
          !paymentResponse.ok ||
          !profileResponse.ok
        ) {
          throw new Error("Unable to fetch dashboard data.");
        }

        const transactionData = await transactionResponse.json();
        const paymentData = await paymentResponse.json();
        const profileData = await profileResponse.json();

        setTransactions(transactionData);
        setPayments(paymentData);

        setCurrentCash(
          profileData.available
            ? Number(profileData.currentCash) || 0
            : 0
        );
      } catch (err) {
        console.error("Dashboard fetch error:", err);

        setError(
          "Unable to load dashboard data. Please check the backend server."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  // Calculate income and expenses
  const totalIncome = transactions
    .filter((tx) => tx.type === "income")
    .reduce((total, tx) => total + Number(tx.amount), 0);

  const totalExpenses = transactions
    .filter((tx) => tx.type === "expense")
    .reduce((total, tx) => total + Number(tx.amount), 0);

  // Current cash + recorded income - recorded expenses
  const currentBalance =
    currentCash + totalIncome - totalExpenses;

  const pendingPayments = payments
    .filter((payment) => payment.status === "Pending")
    .reduce((total, payment) => total + Number(payment.amount), 0);

  const pendingCustomer = payments
    .filter(
      (payment) =>
        payment.type === "customer" &&
        payment.status === "Pending"
    )
    .reduce((total, payment) => total + Number(payment.amount), 0);

  const pendingSupplier = payments
    .filter(
      (payment) =>
        payment.type === "supplier" &&
        payment.status === "Pending"
    )
    .reduce((total, payment) => total + Number(payment.amount), 0);

  // Dashboard cards
  const dashboardStats = [
    {
      title: "Total Income",
      value: formatCurrency(totalIncome),
      change: "Recorded",
      helper: "All income transactions",
      tone: "positive",
      icon: "trending-up",
    },
    {
      title: "Total Expenses",
      value: formatCurrency(totalExpenses),
      change: "Recorded",
      helper: "All expense transactions",
      tone: "warning",
      icon: "receipt",
    },
    {
      title: "Current Balance",
      value: formatCurrency(currentBalance),
      change: currentBalance >= 0 ? "Positive" : "Negative",
      helper: `Opening cash: ${formatCurrency(currentCash)}`,
      tone: currentBalance >= 0 ? "positive" : "warning",
      icon: "wallet",
    },
    {
      title: "Pending Payments",
      value: formatCurrency(pendingPayments),
      change: "Pending",
      helper: "Customer + supplier",
      tone: "warning",
      icon: "clock",
    },
  ];

  // Prepare last six months chart data
  const cashFlowBars = getLastSixMonths();

  transactions.forEach((tx) => {
    if (!tx.date) return;

    const parts = tx.date.split("-");
    if (parts.length !== 3) return;

    const year = Number(parts[0]);
    const month = Number(parts[1]);

    const chartMonth = cashFlowBars.find(
      (item) =>
        item.year === year &&
        item.month === new Date(year, month - 1, 1)
          .toLocaleString("en-IN", { month: "short" })
    );

    if (chartMonth) {
      if (tx.type === "income") {
        chartMonth.income += Number(tx.amount);
      } else if (tx.type === "expense") {
        chartMonth.expense += Number(tx.amount);
      }
    }
  });

  // Latest four transactions
  const recentTransactions = [...transactions]
    .sort((a, b) => {
      return (
        new Date(b.date).getTime() -
        new Date(a.date).getTime()
      );
    })
    .slice(0, 4);

  return (
    <>
      <PageHeader
        title="Business Dashboard"
        description="Here's what's happening with your business cash flow today."
        action={
          <button className="inline-flex items-center gap-2 rounded-xl border border-white bg-white/75 px-3 py-2.5 text-[11px] font-semibold text-slate-600 shadow-sm">
            <CalendarDays size={14} />
            Last 6 months
          </button>
        }
      />

      {error && (
        <div className="mb-5 rounded-xl bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {loading ? (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-500">
          Loading dashboard data...
        </div>
      ) : (
        <>
          {/* Financial summary */}
          <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {dashboardStats.map((stat) => (
              <StatCard key={stat.title} {...stat} />
            ))}
          </section>

          {/* Cash flow chart and payment status */}
          <section className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-[1.65fr_1fr]">
            <ChartCard
              title="Cash flow overview"
              subtitle="Actual income and expenses · Last 6 months"
              data={cashFlowBars}
            />

            <div className="glass-card flex flex-col rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-['Manrope'] text-sm font-extrabold">
                  Payment status
                </h2>

                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-bold text-emerald-700">
                  LIVE DATA
                </span>
              </div>

              <div className="my-5 flex items-center gap-4 rounded-2xl bg-gradient-to-br from-[#e6f2ec] to-[#f1f5f8] p-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-sm">
                  <CheckCircle2 size={24} />
                </div>

                <div>
                  <p className="text-sm font-extrabold text-ink">
                    Payment overview
                  </p>
                  <p className="mt-1 text-[10px] leading-4 text-slate-500">
                    Based on saved customer and supplier payments.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <div className="mb-1.5 flex justify-between text-[11px]">
                    <span className="font-semibold text-slate-500">
                      Pending customer payments
                    </span>
                    <b className="text-ink">
                      {formatCurrency(pendingCustomer)}
                    </b>
                  </div>

                  <div className="h-2 rounded-full bg-slate-100">
                    <div className="h-2 w-full rounded-full bg-ink" />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex justify-between text-[11px]">
                    <span className="font-semibold text-slate-500">
                      Pending supplier payments
                    </span>
                    <b className="text-ink">
                      {formatCurrency(pendingSupplier)}
                    </b>
                  </div>

                  <div className="h-2 rounded-full bg-slate-100">
                    <div className="h-2 w-full rounded-full bg-[#e9a184]" />
                  </div>
                </div>
              </div>

              <div className="mt-auto flex items-start gap-2 border-t border-slate-100 pt-4 mt-5">
                <Sparkles size={15} className="mt-0.5 shrink-0 text-accent" />
                <p className="text-[10px] leading-4 text-slate-500">
                  AI-generated cash-flow insights will be connected in a later stage.
                </p>
              </div>
            </div>
          </section>

          {/* Recent transactions */}
          <section className="glass-card overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-6">
              <div>
                <h2 className="font-['Manrope'] text-sm font-extrabold">
                  Recent transactions
                </h2>
                <p className="mt-1 text-[10px] text-slate-400">
                  Latest recorded business activity
                </p>
              </div>

              <a
                href="/transactions"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-accent hover:underline"
              >
                View all <ArrowUpRight size={13} />
              </a>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <thead>
                  <tr className="border-y border-slate-100 bg-slate-50/60 text-[9px] uppercase tracking-wider text-slate-400">
                    <th className="px-6 py-3 font-bold">Transaction</th>
                    <th className="px-4 py-3 font-bold">Category</th>
                    <th className="px-4 py-3 font-bold">Date</th>
                    <th className="px-4 py-3 font-bold">Amount</th>
                    <th className="px-6 py-3 font-bold">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {recentTransactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="border-b border-slate-100/80 last:border-0 text-[11px]"
                    >
                      <td className="px-6 py-4">
                        <p className="font-bold text-ink">
                          {tx.description || tx.category}
                        </p>
                        <p className="mt-0.5 text-[9px] text-slate-400">
                          {tx.id}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-slate-500">
                        {tx.category}
                      </td>

                      <td className="px-4 py-4 text-slate-500">
                        {tx.date}
                      </td>

                      <td
                        className={`px-4 py-4 font-bold ${
                          tx.type === "income"
                            ? "text-emerald-700"
                            : "text-ink"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {formatCurrency(tx.amount)}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${
                            tx.status === "Received" ||
                            tx.status === "Paid"
                              ? "bg-emerald-50 text-emerald-700"
                              : tx.status === "Pending"
                              ? "bg-orange-50 text-orange-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {recentTransactions.length === 0 && (
                    <tr>
                      <td
                        colSpan="5"
                        className="p-8 text-center text-slate-400"
                      >
                        No transactions available yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-3 text-[9px] text-slate-400">
              <CircleAlert size={12} />
              Figures include opening cash and recorded transactions.
            </div>
          </section>
        </>
      )}
    </>
  );
}
