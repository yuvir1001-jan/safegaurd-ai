import { NavLink } from "react-router-dom";
import {
  Activity, BarChart3, Building2, CreditCard, LayoutDashboard,
  Settings, SlidersHorizontal, WalletCards, X, ShieldCheck, Sparkles, ArrowLeftRight
} from "lucide-react";

const navigation = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard },
  { label: "Business Profile", to: "/business-profile", icon: Building2 },
  { label: "Transactions", to: "/transactions", icon: WalletCards },
  { label: "Payments", to: "/payments", icon: ArrowLeftRight },
  { label: "Cash Flow Forecast", to: "/cash-flow-forecast", icon: BarChart3 },
  { label: "Financial Insights", to: "/insights", icon: Sparkles },
  { label: "Scenario Simulator", to: "/scenario-simulator", icon: SlidersHorizontal },
  { label: "Credit Assessment", to: "/credit-assessment", icon: CreditCard },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {isOpen && <button aria-label="Close navigation overlay" className="sidebar-backdrop fixed inset-0 z-40 lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-white/60 bg-white/75 px-5 py-6 shadow-soft backdrop-blur-xl transition-transform duration-300 lg:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-9 flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink text-white">
              <ShieldCheck size={22} strokeWidth={2.2} />
            </div>
            <div>
              <p className="font-['Manrope'] text-[17px] font-extrabold tracking-tight text-ink">CashGuard <span className="text-accent">AI</span></p>
              <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-slate-400">Cash-flow intelligence</p>
            </div>
          </div>
          <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" onClick={onClose} aria-label="Close sidebar"><X size={19} /></button>
        </div>

        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Workspace</p>
        <nav className="flex flex-col gap-1">
          {navigation.map(({ label, to, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"} onClick={onClose}
              className={({ isActive }) => `nav-link flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold ${isActive ? "nav-link-active" : "text-slate-500"}`}>
              <Icon size={18} strokeWidth={1.9} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="my-6 border-t border-slate-200/70" />
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Preferences</p>
        <NavLink to="/settings" onClick={onClose} className={({ isActive }) => `nav-link flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold ${isActive ? "nav-link-active" : "text-slate-500"}`}>
          <Settings size={18} strokeWidth={1.9} />
          <span>Settings</span>
        </NavLink>

        <div className="mt-auto rounded-2xl bg-gradient-to-br from-[#e8eef9] to-[#f3eafa] p-4">
          <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl bg-white text-accent"><Activity size={17} /></div>
          <p className="text-xs font-bold text-ink">Your cash, clearer.</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">Understand what’s coming in, going out, and what’s next.</p>
          <p className="mt-3 text-[9px] font-semibold uppercase tracking-wider text-slate-400">Stage 1 · Demo workspace</p>
        </div>
      </aside>
    </>
  );
}