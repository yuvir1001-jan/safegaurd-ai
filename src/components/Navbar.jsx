import { Bell, Menu, Search, ChevronDown } from "lucide-react";

export default function Navbar({ onMenuClick }) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/60 bg-[#edf1fa]/75 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-9">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <button onClick={onMenuClick} aria-label="Open navigation" className="rounded-xl border border-white bg-white/80 p-2 text-ink shadow-sm lg:hidden"><Menu size={19} /></button>
          <div className="hidden sm:block">
            <p className="font-['Manrope'] text-sm font-bold text-ink">Business overview</p>
            <p className="text-[11px] text-slate-400">Monday, 28 December 2026</p>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-end gap-2 sm:gap-3">
          <label className="hidden max-w-[340px] flex-1 items-center gap-2 rounded-xl border border-white bg-white/75 px-3 py-2.5 text-slate-400 shadow-sm md:flex">
            <Search size={16} />
            <input aria-label="Search dashboard" placeholder="Search anything..." className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-slate-400" />
            <span className="rounded-md border border-slate-200 px-1.5 py-0.5 text-[9px]">⌘ K</span>
          </label>
          <button aria-label="Notifications" className="relative rounded-xl border border-white bg-white/75 p-2.5 text-slate-500 shadow-sm hover:text-ink">
            <Bell size={18} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent ring-2 ring-white" />
          </button>
          <button className="flex items-center gap-2 rounded-xl border border-white bg-white/75 p-1.5 pr-2.5 shadow-sm">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#dce5f4] text-[11px] font-bold text-ink">AP</div>
            <span className="hidden text-left sm:block"><span className="block text-[11px] font-bold text-ink">Aarav Patel</span><span className="block text-[9px] text-slate-400">Business owner</span></span>
            <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
          </button>
        </div>
      </div>
    </header>
  );
}