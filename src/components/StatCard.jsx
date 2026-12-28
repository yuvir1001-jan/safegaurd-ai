import { ArrowDownRight, ArrowUpRight, Clock3, ReceiptText, TrendingUp, Wallet } from "lucide-react";

const iconMap = { wallet: Wallet, "trending-up": TrendingUp, receipt: ReceiptText, clock: Clock3 };

export default function StatCard({ title, value, change, helper, tone = "neutral", icon }) {
  const Icon = iconMap[icon] || Wallet;
  const positive = tone === "positive";
  const warning = tone === "warning";

  return (
    <article className="glass-card rounded-2xl p-4 sm:p-5">
      <div className="mb-5 flex items-start justify-between gap-2">
        <p className="max-w-[170px] text-xs font-semibold leading-5 text-slate-500">{title}</p>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${warning ? "bg-orange-50 text-accent" : "bg-[#edf1fa] text-ink"}`}><Icon size={17} /></span>
      </div>
      <p className="font-['Manrope'] text-[clamp(1.25rem,2vw,1.65rem)] font-extrabold tracking-tight text-ink">{value}</p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px]">
        <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-1 font-bold ${positive ? "bg-emerald-50 text-emerald-700" : warning ? "bg-orange-50 text-orange-700" : "bg-slate-100 text-slate-600"}`}>
          {positive ? <ArrowUpRight size={12} /> : warning ? <Clock3 size={11} /> : <ArrowDownRight size={12} />}
          {change}
        </span>
        <span className="text-slate-400">{helper}</span>
      </div>
    </article>
  );
}