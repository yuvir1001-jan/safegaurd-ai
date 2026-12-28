import PageHeader from "../components/PageHeader";
import { Bell, CircleUserRound, Shield, SlidersHorizontal } from "lucide-react";

const settings = [{icon:CircleUserRound,title:"Account details",description:"Manage your name and business contact details."},{icon:Bell,title:"Notifications",description:"Choose which product updates you would like to see."},{icon:Shield,title:"Privacy and security",description:"Review security and data preferences."},{icon:SlidersHorizontal,title:"Display preferences",description:"Adjust how information is shown in your workspace."}];

export default function Settings() {
  return <><PageHeader title="Settings" description="Manage your CashGuard AI workspace preferences."/><div className="grid max-w-4xl gap-3">{settings.map(({icon:Icon,title,description})=><section key={title} className="glass-card flex items-center gap-4 rounded-2xl p-4 sm:p-5"><div className="rounded-xl bg-[#edf1fa] p-3 text-ink"><Icon size={19}/></div><div className="min-w-0 flex-1"><h2 className="text-xs font-extrabold text-ink">{title}</h2><p className="mt-1 text-[10px] text-slate-400">{description}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-bold text-slate-400">Coming soon</span></section>)}</div></>;
}