import { ArrowUpRight, CalendarDays, CheckCircle2, CircleAlert, Sparkles } from "lucide-react";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import ChartCard from "../components/ChartCard";
import { cashFlowBars, dashboardStats, recentTransactions } from "../data/mockData";

export default function Dashboard() {
  return (
    <>
      <PageHeader title="Good morning, Aarav 👋" description="Here’s what’s happening with your business cash flow today."
        action={<button className="inline-flex items-center gap-2 rounded-xl border border-white bg-white/75 px-3 py-2.5 text-[11px] font-semibold text-slate-600 shadow-sm"><CalendarDays size={14} /> Last 6 months</button>} />

      <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {dashboardStats.map((stat) => <StatCard key={stat.title} {...stat} />)}
      </section>

      <section className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-[1.65fr_1fr]">
        <ChartCard title="Cash flow overview" subtitle="Income and expenses · July – December 2026" data={cashFlowBars} />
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

      <section className="glass-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-6">
          <div><h2 className="font-['Manrope'] text-sm font-extrabold">Recent transactions</h2><p className="mt-1 text-[10px] text-slate-400">A preview of your latest business activity</p></div>
          <a href="/transactions" className="inline-flex items-center gap-1 text-[11px] font-bold text-accent hover:underline">View all <ArrowUpRight size={13} /></a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead><tr className="border-y border-slate-100 bg-slate-50/60 text-[9px] uppercase tracking-wider text-slate-400"><th className="px-6 py-3 font-bold">Transaction</th><th className="px-4 py-3 font-bold">Category</th><th className="px-4 py-3 font-bold">Date</th><th className="px-4 py-3 font-bold">Amount</th><th className="px-6 py-3 font-bold">Status</th></tr></thead>
            <tbody>{recentTransactions.slice(0, 4).map((tx) => <tr key={tx.id} className="border-b border-slate-100/80 last:border-0 text-[11px]"><td className="px-6 py-4"><p className="font-bold text-ink">{tx.name}</p><p className="mt-0.5 text-[9px] text-slate-400">{tx.id}</p></td><td className="px-4 py-4 text-slate-500">{tx.category}</td><td className="px-4 py-4 text-slate-500">{tx.date}</td><td className={`px-4 py-4 font-bold ${tx.amount.startsWith("+") ? "text-emerald-700" : "text-ink"}`}>{tx.amount}</td><td className="px-6 py-4"><span className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${tx.status === "Received" ? "bg-emerald-50 text-emerald-700" : tx.status === "Pending" ? "bg-orange-50 text-orange-700" : "bg-slate-100 text-slate-500"}`}>{tx.status}</span></td></tr>)}</tbody>
          </table>
        </div>
        <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-3 text-[9px] text-slate-400"><CircleAlert size={12} /> All figures and transactions shown are fictional placeholder data for UI development.</div>
      </section>
    </>
  );
}