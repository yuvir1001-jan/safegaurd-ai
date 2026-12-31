
export default function ChartCard({ title, subtitle, data, legend = true }) {
  const max = Math.max(
    1,
    ...data.map((item) =>
      Math.max(item.income, item.expense)
    )
  );

  return (
    <section className="glass-card rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-['Manrope'] text-sm font-extrabold text-ink">
            {title}
          </h2>
          <p className="mt-1 text-[11px] text-slate-400">{subtitle}</p>
        </div>

        {legend && (
          <div className="flex items-center gap-3 text-[10px] font-medium text-slate-500">
            <span className="flex items-center gap-1.5">
              <i className="h-2 w-2 rounded-full bg-ink" />
              Income
            </span>
            <span className="flex items-center gap-1.5">
              <i className="h-2 w-2 rounded-full bg-[#e9a184]" />
              Expenses
            </span>
          </div>
        )}
      </div>

      <div className="mt-7 flex h-44 items-end justify-between gap-2 sm:gap-4">
        {data.map((item) => (
          <div
            key={item.month}
            className="flex h-full flex-1 flex-col items-center justify-end gap-2"
          >
            <div className="flex h-[calc(100%-18px)] w-full items-end justify-center gap-1 sm:gap-2">
              <div
                title={`Income ₹${item.income}`}
                className="w-[34%] max-w-7 rounded-t-md bg-ink/90 transition-all"
                style={{
                  height: `${(item.income / max) * 100}%`,
                }}
              />

              <div
                title={`Expenses ₹${item.expense}`}
                className="w-[34%] max-w-7 rounded-t-md bg-[#e9a184]"
                style={{
                  height: `${(item.expense / max) * 100}%`,
                }}
              />
            </div>

            <span className="text-[10px] font-medium text-slate-400">
              {item.month}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-4 border-t border-slate-100 pt-3 text-[10px] text-slate-400">
        Based on transactions recorded in CashGuard AI.
      </p>
    </section>
  );
}
