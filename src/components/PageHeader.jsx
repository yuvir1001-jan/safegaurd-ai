export default function PageHeader({ eyebrow = "CASHGUARD AI", title, description, action }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[.2em] text-accent">{eyebrow}</p>
        <h1 className="font-['Manrope'] text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-xs leading-5 text-slate-500 sm:text-[13px]">{description}</p>}
      </div>
      {action}
    </div>
  );
}