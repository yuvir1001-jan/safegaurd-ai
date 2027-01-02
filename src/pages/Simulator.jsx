import { useEffect, useMemo, useState } from "react";
import PageHeader from "../components/PageHeader";
import {
  Activity,
  Info,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  Download,
  Clock3,
} from "lucide-react";
import { loadTransactions } from "../utils/transactionStorage";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const presets = {
  Best: { salesChange: 20, expenseChange: -5, paymentDelay: 0, oneTimeCost: 0 },
  Normal: { salesChange: 0, expenseChange: 0, paymentDelay: 0, oneTimeCost: 0 },
  Worst: { salesChange: -25, expenseChange: 15, paymentDelay: 15, oneTimeCost: 50000 },
};


function TermLabel({ children, explanation }) {
  return (
    <span className="group relative inline-flex items-center gap-1">
      <span>{children}</span>
      <button
        type="button"
        aria-label={`Explain ${children}`}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 outline-none hover:text-[#5265a8] focus-visible:ring-2 focus-visible:ring-indigo-400"
      >
        <Info size={13} />
      </button>
      <span role="tooltip" className="pointer-events-none absolute bottom-full left-0 z-30 mb-2 hidden w-56 rounded-lg border border-slate-200 bg-white p-3 text-[11px] font-normal leading-5 text-slate-600 shadow-xl group-hover:block group-focus-within:block">
        {explanation}
      </span>
    </span>
  );
}

function NumberControl({ label, value, onChange, min, max, step = 1, suffix = "%" }) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commitDraft = () => {
    if (draft.trim() === "") {
      setDraft(String(value));
      return;
    }
    const parsed = Number(draft);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const next = clamp(parsed, min, max);
    onChange(next);
    setDraft(String(next));
  };

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white/55 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <label className="text-xs font-bold text-slate-600">
            <TermLabel explanation={label === "Sales change" ? "The percentage increase or decrease applied to expected cash inflow." : label === "Expense change" ? "The percentage increase or decrease applied to expected cash outflow." : label === "Payment delay" ? "How many days the selected portion of expected customer payments is shifted later." : "An additional one-off expense applied on the first day of the projection."}>{label}</TermLabel>
          </label>
        <div className="flex items-center gap-1">
          <input
            type="text"
            inputMode="decimal"
            value={draft}
            aria-label={label}
            onChange={(event) => {
              const nextDraft = event.target.value;
              if (/^-?\d*\.?\d*$/.test(nextDraft)) {
                setDraft(nextDraft);
                if (nextDraft !== "" && nextDraft !== "-" && Number.isFinite(Number(nextDraft))) {
                  const parsed = Number(nextDraft);
                  if (parsed >= min && parsed <= max) onChange(parsed);
                }
              }
            }}
            onBlur={commitDraft}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-right text-sm font-bold text-ink outline-none focus:border-indigo-400"
          />
          <span className="text-xs text-slate-400">{suffix}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={clamp(value, min, max)}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full accent-[#5265a8]"
        aria-label={`${label} slider`}
      />
      <div className="mt-1 flex justify-between text-[10px] text-slate-400">
        <span>{min}{suffix}</span><span>{max}{suffix}</span>
      </div>
    </div>
  );
}

function ResultCard({ title, value, note, tone = "neutral" }) {
  const toneClass = tone === "positive"
    ? "text-emerald-700 bg-emerald-50"
    : tone === "warning"
      ? "text-orange-700 bg-orange-50"
      : "text-ink bg-[#edf1fa]";

  return (
    <article className="glass-card rounded-2xl p-4">
      <p className="text-xs font-semibold text-slate-500">{title}</p>
      <p className="mt-3 font-['Manrope'] text-xl font-extrabold tracking-tight text-ink">{value}</p>
      <span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${toneClass}`}>{note}</span>
    </article>
  );
}

function ComparisonChart({ baseline, simulated, selectedRange, onRangeChange }) {
  const [activeDay, setActiveDay] = useState(0);
  const days = selectedRange === "10d" ? 10 : selectedRange === "15d" ? 15 : selectedRange === "1m" ? 30 : 90;
  const points = Array.from({ length: days }, (_, index) => ({
    day: index + 1,
    base: baseline.days[index].closing,
    scenario: simulated.days[index].closing,
  }));
  const safeActiveDay = Math.min(activeDay, days - 1);
  const selectedBaseline = baseline.days[safeActiveDay];
  const selectedScenario = simulated.days[safeActiveDay];
  const allValues = points.flatMap((point) => [point.base, point.scenario]);
  const minValue = Math.min(0, ...allValues);
  const maxValue = Math.max(1, ...allValues);
  const range = Math.max(1, maxValue - minValue);
  const x = (index) => 24 + (index / Math.max(1, points.length - 1)) * 332;
  const y = (value) => 166 - ((value - minValue) / range) * 130;
  const basePoints = points.map((point, index) => `${x(index)},${y(point.base)}`).join(" ");
  const scenarioPoints = points.map((point, index) => `${x(index)},${y(point.scenario)}`).join(" ");
  const tickDays = [...new Set([1, Math.ceil(days / 3), Math.ceil((days * 2) / 3), days])];
  const activeX = x(safeActiveDay);

  return (
    <section className="glass-card min-w-0 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-['Manrope'] text-sm font-extrabold text-ink">Cash-flow comparison</h2>
          <p className="mt-1 text-[11px] text-slate-400">Estimated closing cash balance over the selected period.</p>
        </div>
        <div className="flex gap-3 text-[10px] font-semibold text-slate-500">
          <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#5265a8]" />Baseline</span>
          <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#e9a184]" />Scenario</span>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2" aria-label="Chart time range">
        {[{ value: "10d", label: "10 Days" }, { value: "15d", label: "15 Days" }, { value: "1m", label: "1 Month" }, { value: "3m", label: "3 Months" }].map((option) => (
          <button key={option.value} type="button" onClick={() => { onRangeChange(option.value); setActiveDay(0); }} aria-pressed={selectedRange === option.value} className={`rounded-lg px-3 py-2 text-[11px] font-bold transition ${selectedRange === option.value ? "bg-ink text-white" : "border border-slate-200 bg-white/70 text-slate-600 hover:bg-white"}`}>
            {option.label}
          </button>
        ))}
      </div>
      <div className="mt-3 w-full">
        <svg viewBox="0 0 380 195" role="group" aria-label={`Interactive baseline and scenario closing cash chart over ${days} days`} className="block h-auto w-full overflow-visible">
          {[36, 79, 122, 166].map((line) => <line key={line} x1="20" x2="360" y1={line} y2={line} stroke="#dce3ef" strokeDasharray="4 5" />)}
          <line x1={activeX} x2={activeX} y1="25" y2="168" stroke="#94a3b8" strokeDasharray="3 4" strokeWidth="1.2" />
          <polyline points={basePoints} fill="none" stroke="#5265a8" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points={scenarioPoints} fill="none" stroke="#e9a184" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={activeX} cy={y(selectedBaseline.closing)} r="4.5" fill="#5265a8" stroke="white" strokeWidth="2" />
          <circle cx={activeX} cy={y(selectedScenario.closing)} r="4.5" fill="#e9a184" stroke="white" strokeWidth="2" />
          {points.map((point, index) => (
            <rect
              key={point.day}
              x={x(index) - Math.max(2, 166 / Math.max(1, days - 1))}
              y="25"
              width={Math.max(4, 332 / Math.max(1, days - 1))}
              height="143"
              fill="transparent"
              role="button"
              tabIndex={0}
              aria-label={`Show cash-flow details for Day ${point.day}`}
              onMouseEnter={() => setActiveDay(index)}
              onFocus={() => setActiveDay(index)}
              onClick={() => setActiveDay(index)}
              onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setActiveDay(index); } }}
              style={{ cursor: "crosshair" }}
            />
          ))}
          {tickDays.map((day) => { const index = day - 1; return <text key={day} x={x(index)} y="188" textAnchor="middle" fill="#94a3b8" fontSize="9">Day {day}</text>; })}
        </svg>
      </div>
      <div className="mt-3 rounded-xl border border-slate-200 bg-white/75 p-3" aria-live="polite">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-ink">Day {selectedBaseline.day} details</p>
          <p className="text-[10px] text-slate-400">Hover, tap or focus a point on the chart</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[{ label: "Baseline", item: selectedBaseline, color: "text-[#5265a8]" }, { label: "Scenario", item: selectedScenario, color: "text-[#c77e60]" }].map(({ label, item, color }) => (
            <div key={label} className="rounded-lg bg-slate-50/90 p-3">
              <p className={`mb-2 text-[11px] font-extrabold ${color}`}>{label}</p>
              <div className="space-y-1.5 text-[10px] text-slate-500">
                <div className="flex justify-between gap-2"><span>Sales estimate*</span><strong className="text-slate-700">{money(item.salesEstimate)}</strong></div>
                <div className="flex justify-between gap-2"><span>Cash inflow</span><strong className="text-emerald-700">{money(item.inflow)}</strong></div>
                <div className="flex justify-between gap-2"><span>Cash outflow</span><strong className="text-rose-700">{money(item.outflow)}</strong></div>
                <div className="flex justify-between gap-2"><span>Opening balance</span><strong className="text-slate-700">{money(item.opening)}</strong></div>
                <div className="flex justify-between gap-2 border-t border-slate-200 pt-1.5"><span>Closing balance</span><strong className="text-slate-900">{money(item.closing)}</strong></div>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[9px] leading-4 text-slate-400">*Sales estimate is represented by the adjusted daily sales/inflow assumption. It is not separately recorded revenue. All daily figures are illustrative estimates until dated transaction data is connected.</p>
      </div>
      <p className="mt-2 text-[10px] leading-5 text-slate-400">Daily values are estimates spread evenly from the monthly assumptions. They are not actual daily forecasts.</p>
    </section>
  );
}

function buildProjection({ openingCash, expectedInflow, expectedOutflow, salesChange = 0, expenseChange = 0, paymentDelay = 0, oneTimeCost = 0 }) {
  // Monthly totals are spread evenly across 30 days as an explicit demo assumption.
  // A selected portion of each day's inflow is shifted forward by paymentDelay days.
  const days = 90;
  const delayShare = clamp(paymentDelay / 30, 0, 1) * 0.5;
  const dailyInflow = (expectedInflow * (1 + salesChange / 100)) / 30;
  const dailyOutflow = (expectedOutflow * (1 + expenseChange / 100)) / 30;
  const delayedPerDay = dailyInflow * delayShare;
  const onTimePerDay = dailyInflow - delayedPerDay;
  let opening = openingCash;
  const daily = [];

  for (let index = 0; index < days; index += 1) {
    const delayedReceived = index >= paymentDelay && paymentDelay > 0 ? delayedPerDay : 0;
    const inflow = onTimePerDay + delayedReceived;
    const outflow = dailyOutflow + (index === 0 ? oneTimeCost : 0);
    const closing = opening + inflow - outflow;
    daily.push({ day: index + 1, opening, salesEstimate: dailyInflow, inflow, outflow, closing });
    opening = closing;
  }

  const months = [0, 1, 2].map((monthIndex) => {
    const slice = daily.slice(monthIndex * 30, (monthIndex + 1) * 30);
    return {
      name: `Month ${monthIndex + 1}`,
      opening: slice[0].opening,
      inflow: slice.reduce((sum, day) => sum + day.inflow, 0),
      outflow: slice.reduce((sum, day) => sum + day.outflow, 0),
      closing: slice[slice.length - 1].closing,
    };
  });

  const delayedBeyondHorizon = paymentDelay > 0 ? delayedPerDay * Math.min(paymentDelay, days) : 0;
  return {
    opening: openingCash,
    days: daily,
    months,
    closing: daily[daily.length - 1].closing,
    totalInflow: daily.reduce((sum, day) => sum + day.inflow, 0),
    totalOutflow: daily.reduce((sum, day) => sum + day.outflow, 0),
    deferredBeyondHorizon: delayedBeyondHorizon,
  };
}


function buildCashRunway({ projection, expectedInflow, expectedOutflow, salesChange, expenseChange }) {
  const dailyInflow = (expectedInflow * (1 + salesChange / 100)) / 30;
  const dailyOutflow = (expectedOutflow * (1 + expenseChange / 100)) / 30;
  const netDailyBurn = dailyOutflow - dailyInflow;
  const firstZeroDay = projection.days.find((day) => day.closing <= 0)?.day ?? null;

  let daysUntilZero = null;
  let status = "no-burn";
  if (firstZeroDay !== null) {
    daysUntilZero = firstZeroDay;
    status = "depleted";
  } else if (netDailyBurn > 0 && projection.closing > 0) {
    daysUntilZero = 90 + projection.closing / netDailyBurn;
    status = "burning";
  } else if (netDailyBurn <= 0) {
    status = "sustainable";
  }

  // Keep the visual horizon readable: show up to 365 days, even if the
  // calculated runway is longer. The post-Day-90 segment is a steady-state estimate.
  const chartEndDay = daysUntilZero === null
    ? 90
    : Math.max(1, Math.min(365, Math.ceil(daysUntilZero)));
  const chartPoints = projection.days.slice(0, Math.min(90, chartEndDay)).map((day) => ({
    day: day.day,
    closing: day.closing,
  }));

  if (chartEndDay > 90 && status === "burning") {
    for (let day = 91; day <= chartEndDay; day += 1) {
      chartPoints.push({
        day,
        closing: projection.closing - netDailyBurn * (day - 90),
      });
    }
  }

  return {
    status,
    daysUntilZero,
    netDailyBurn,
    dailyInflow,
    dailyOutflow,
    chartPoints,
    chartEndDay,
    exceedsChartHorizon: daysUntilZero !== null && daysUntilZero > 365,
  };
}

function CashRunwayCard({ runway }) {
  const values = runway.chartPoints.map((point) => point.closing);
  const minValue = Math.min(0, ...values);
  const maxValue = Math.max(1, ...values);
  const valueRange = Math.max(1, maxValue - minValue);
  const width = 620;
  const height = 230;
  const left = 36;
  const right = 16;
  const top = 18;
  const bottom = 34;
  const x = (index) => left + (index / Math.max(1, runway.chartPoints.length - 1)) * (width - left - right);
  const y = (value) => top + ((maxValue - value) / valueRange) * (height - top - bottom);
  const linePoints = runway.chartPoints.map((point, index) => `${x(index)},${y(point.closing)}`).join(" ");
  const zeroY = y(0);
  const statusText = runway.status === "depleted"
    ? `Cash reaches zero around Day ${runway.daysUntilZero}.`
    : runway.status === "burning"
      ? runway.exceedsChartHorizon
        ? `Estimated runway is more than 365 days (about ${Math.ceil(runway.daysUntilZero)} days at the current net burn).`
        : `At the current net burn, cash is estimated to reach zero around Day ${Math.ceil(runway.daysUntilZero)}.`
      : "Under the current assumptions, projected daily inflows cover or exceed daily outflows after the initial projection.";

  return (
    <section className="glass-card mt-5 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-[#edf1fa] p-2.5 text-[#5265a8]"><Clock3 size={20} /></div>
          <div>
            <h2 className="font-['Manrope'] text-sm font-extrabold text-ink">Cash runway analysis</h2>
            <p className="mt-1 text-[11px] text-slate-400">How long available cash can cover expenses under the selected scenario.</p>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-[10px] font-bold ${runway.status === "depleted" ? "bg-rose-50 text-rose-700" : runway.status === "burning" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
          {runway.status === "depleted" ? "Cash depleted in projection" : runway.status === "burning" ? "Net cash burn" : "No net cash burn"}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-white/65 p-3">
          <p className="text-[10px] font-semibold text-slate-500">Estimated cash runway</p>
          <p className="mt-1 text-lg font-extrabold text-ink">{runway.daysUntilZero === null ? "No depletion" : `~${Math.ceil(runway.daysUntilZero)} days`}</p>
        </div>
        <div className="rounded-xl bg-white/65 p-3">
          <p className="text-[10px] font-semibold text-slate-500">Average daily outflow</p>
          <p className="mt-1 text-lg font-extrabold text-ink">{money(runway.dailyOutflow)}</p>
        </div>
        <div className="rounded-xl bg-white/65 p-3">
          <p className="text-[10px] font-semibold text-slate-500">Average daily net burn</p>
          <p className={`mt-1 text-lg font-extrabold ${runway.netDailyBurn > 0 ? "text-amber-700" : "text-emerald-700"}`}>{runway.netDailyBurn > 0 ? money(runway.netDailyBurn) : `${money(Math.abs(runway.netDailyBurn))} surplus`}</p>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-white/70 p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-ink">Projected available cash</p>
          <p className="text-[10px] text-slate-400">Zero line marks cash exhaustion</p>
        </div>
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Projected cash runway graph showing estimated cash balance over time" className="block h-auto w-full">
          {[0, 1, 2, 3].map((tick) => {
            const gridY = top + (tick / 3) * (height - top - bottom);
            return <line key={tick} x1={left} x2={width - right} y1={gridY} y2={gridY} stroke="#e2e8f0" strokeDasharray="4 5" />;
          })}
          <line x1={left} x2={width - right} y1={zeroY} y2={zeroY} stroke="#e11d48" strokeWidth="1.5" strokeDasharray="6 4" />
          <polyline points={linePoints} fill="none" stroke="#5265a8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={x(0)} cy={y(runway.chartPoints[0].closing)} r="4" fill="#5265a8" />
          {runway.daysUntilZero !== null && runway.daysUntilZero <= runway.chartEndDay && (
            <circle cx={x(Math.min(runway.chartPoints.length - 1, Math.max(0, Math.ceil(runway.daysUntilZero) - 1)))} cy={zeroY} r="5" fill="#e11d48" stroke="white" strokeWidth="2" />
          )}
          <text x={left} y={height - 10} fill="#94a3b8" fontSize="10">Day 1</text>
          <text x={width - right} y={height - 10} textAnchor="end" fill="#94a3b8" fontSize="10">Day {runway.chartEndDay}</text>
          <text x={width - right - 2} y={Math.max(12, zeroY - 6)} textAnchor="end" fill="#e11d48" fontSize="9">₹0</text>
        </svg>
        <p className="mt-2 text-xs leading-5 text-slate-600">{statusText}</p>
      </div>
      <p className="mt-3 text-[10px] leading-5 text-slate-400">Runway uses the selected scenario's daily cash-flow projection. After Day 90, the graph extends the same daily inflow and outflow assumptions; this is an estimate, not a guarantee. If inflows cover outflows, the tool reports no depletion under the current assumptions.</p>
    </section>
  );
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[character]));
}

function createReportHtml({ scenario, openingCash, expectedInflow, expectedOutflow, safeLimit, salesChange, expenseChange, paymentDelay, oneTimeCost, baseline, simulated, difference, risk, insights, runway }) {
  const reportRows = simulated.months.map((month) => `<tr><td>${escapeHtml(month.name)}</td><td>${money(month.opening)}</td><td>${money(month.inflow)}</td><td>${money(month.outflow)}</td><td>${money(month.closing)}</td></tr>`).join("");
  const insightRows = insights.map((insight) => `<li>${escapeHtml(insight)}</li>`).join("");
  const graphValues = simulated.days.map((day) => day.closing);
  const graphMin = Math.min(0, ...graphValues);
  const graphMax = Math.max(1, ...graphValues);
  const graphRange = Math.max(1, graphMax - graphMin);
  const chartPoints = simulated.days.map((day, index) => {
    const x = 30 + (index / 89) * 540;
    const y = 175 - ((day.closing - graphMin) / graphRange) * 145;
    return `${x},${y}`;
  }).join(" ");
  const zeroY = 30 + ((graphMax - 0) / graphRange) * 145;
  const runwayValues = runway.chartPoints.map((point) => point.closing);
  const runwayMin = Math.min(0, ...runwayValues);
  const runwayMax = Math.max(1, ...runwayValues);
  const runwayRange = Math.max(1, runwayMax - runwayMin);
  const runwaySvgPoints = runway.chartPoints.map((point, index) => {
    const x = 30 + (index / Math.max(1, runway.chartPoints.length - 1)) * 540;
    const y = 175 - ((point.closing - runwayMin) / runwayRange) * 145;
    return `${x},${y}`;
  }).join(" ");
  const runwayZeroY = 30 + ((runwayMax - 0) / runwayRange) * 145;
  const runwayText = runway.daysUntilZero === null
    ? "No cash depletion under the current inflow and outflow assumptions."
    : `Estimated cash depletion around Day ${Math.ceil(runway.daysUntilZero)}.`;

  return `<!doctype html><html><head><meta charset="utf-8"><title>CashGuard AI - Simulation Report</title><style>
    *{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#172033;margin:0;padding:34px;line-height:1.45}h1{margin:0 0 5px;font-size:24px}h2{font-size:16px;margin:25px 0 9px;color:#26365d}p,li{font-size:12px;color:#536078}.muted{color:#7b879b;font-size:11px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:16px 0}.card{border:1px solid #dfe5ef;border-radius:10px;padding:12px}.card small{display:block;color:#68758a;font-size:10px}.card strong{display:block;margin-top:5px;font-size:17px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{text-align:left;padding:9px;border-bottom:1px solid #e5eaf1}th{color:#68758a;background:#f5f7fb}.formula{background:#f5f7fb;padding:10px;border-radius:7px;font-size:11px;color:#34415b}.chart{width:100%;border:1px solid #e1e6ef;border-radius:10px;padding:10px}.notice{padding:11px;border-radius:8px;background:#f5f7fb;font-size:12px}@media print{body{padding:18px}.no-print{display:none}}
    </style></head><body>
    <h1>CashGuard AI – Simulation Report</h1><p class="muted">Generated from the current simulator assumptions. Values are illustrative estimates, not verified business records.</p>
    <h2>Scenario overview</h2><div class="grid"><div class="card"><small>Selected scenario</small><strong>${escapeHtml(scenario)}</strong></div><div class="card"><small>Baseline closing cash</small><strong>${money(baseline.closing)}</strong></div><div class="card"><small>Scenario closing cash</small><strong>${money(simulated.closing)}</strong></div></div>
    <h2>Financial assumptions</h2><table><tbody><tr><td>Opening cash</td><td>${money(openingCash)}</td></tr><tr><td>Expected monthly inflow</td><td>${money(expectedInflow)}</td></tr><tr><td>Expected monthly outflow</td><td>${money(expectedOutflow)}</td></tr><tr><td>Minimum safe cash balance</td><td>${money(safeLimit)}</td></tr><tr><td>Sales change</td><td>${salesChange}%</td></tr><tr><td>Expense change</td><td>${expenseChange}%</td></tr><tr><td>Payment delay</td><td>${paymentDelay} days</td></tr><tr><td>One-time cost</td><td>${money(oneTimeCost)}</td></tr></tbody></table>
    <h2>Results and risk</h2><div class="grid"><div class="card"><small>Change vs baseline</small><strong>${difference >= 0 ? "+" : "−"}${money(Math.abs(difference))}</strong></div><div class="card"><small>Lowest projected balance</small><strong>${money(risk.lowestBalance)}</strong></div><div class="card"><small>First safe-limit breach</small><strong>${risk.firstBreachDay ? `Day ${risk.firstBreachDay}` : "No breach"}</strong></div></div>
    <div class="notice"><strong>Cash safety:</strong> ${risk.level === "critical" ? "Critical – projected cash becomes negative." : risk.level === "warning" ? "Warning – projected cash falls below the selected safe limit." : "Safe – projected cash stays at or above the selected safe limit."} Additional cash needed to restore the lowest balance to the safe limit: ${money(risk.additionalCashNeeded)}.</div>
    <h2>Cash runway</h2><div class="notice"><strong>${runway.daysUntilZero === null ? "No depletion estimated" : `Estimated runway: ${Math.ceil(runway.daysUntilZero)} days`}</strong><br>${escapeHtml(runwayText)} Average daily outflow: ${money(runway.dailyOutflow)}. Average daily net burn: ${money(runway.netDailyBurn)}.</div>
    <div class="chart" style="margin-top:10px"><svg viewBox="0 0 600 205" width="100%" role="img" aria-label="Cash runway graph"><line x1="30" x2="570" y1="${runwayZeroY}" y2="${runwayZeroY}" stroke="#e11d48" stroke-dasharray="5 4"/><polyline points="${runwaySvgPoints}" fill="none" stroke="#5265a8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="30" y="198" font-size="10" fill="#7b879b">Day 1</text><text x="570" y="198" text-anchor="end" font-size="10" fill="#7b879b">Day ${runway.chartEndDay}</text></svg></div>
    <h2>90-day scenario cash balance</h2><div class="chart"><svg viewBox="0 0 600 205" width="100%" role="img" aria-label="Scenario closing cash balance over 90 days"><line x1="30" x2="570" y1="${zeroY}" y2="${zeroY}" stroke="#e11d48" stroke-dasharray="5 4"/><polyline points="${chartPoints}" fill="none" stroke="#5265a8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="30" y="198" font-size="10" fill="#7b879b">Day 1</text><text x="570" y="198" text-anchor="end" font-size="10" fill="#7b879b">Day 90</text></svg></div>
    <h2>Monthly breakdown</h2><table><thead><tr><th>Period</th><th>Opening cash</th><th>Cash received</th><th>Cash spent</th><th>Closing cash</th></tr></thead><tbody>${reportRows}</tbody></table>
    <h2>Scenario insights</h2><ul>${insightRows}</ul>
    <h2>Key formulas</h2><p class="formula">Closing cash = Opening cash + Cash inflow − Cash outflow</p><p class="formula">Adjusted daily inflow = (Monthly expected inflow × (1 + Sales change ÷ 100)) ÷ 30</p><p class="formula">Adjusted daily outflow = (Monthly expected outflow × (1 + Expense change ÷ 100)) ÷ 30</p><p class="formula">Additional cash needed = max(0, Safe limit − Lowest projected balance)</p>
    <p class="muted">Important: Monthly assumptions are distributed evenly across 30 days. The post-Day-90 cash runway is a steady-state estimate based on the same daily inflow and outflow assumptions. This report is for scenario exploration only, not a credit decision or financial advice.</p>
    <p class="no-print muted">Use your browser's Print dialog and choose “Save as PDF” to save this report.</p>
    <script>window.addEventListener('load',function(){setTimeout(function(){window.print()},350)})</script></body></html>`;
}

export default function Simulator() {
  const [openingCash, setOpeningCash] = useState(842500);
  const [expectedInflow, setExpectedInflow] = useState(1280000);
  const [expectedOutflow, setExpectedOutflow] = useState(635200);
  const [safeLimit, setSafeLimit] = useState(200000);
  const [scenario, setScenario] = useState("Normal");
  const [salesChange, setSalesChange] = useState(0);
  const [expenseChange, setExpenseChange] = useState(0);
  const [paymentDelay, setPaymentDelay] = useState(0);
  const [oneTimeCost, setOneTimeCost] = useState(0);
  const [selectedRange, setSelectedRange] = useState("3m");

  const transactionCount = useMemo(() => loadTransactions().length, []);

  const baseline = useMemo(
    () => buildProjection({ openingCash, expectedInflow, expectedOutflow }),
    [openingCash, expectedInflow, expectedOutflow]
  );

  const simulated = useMemo(
    () => buildProjection({
      openingCash,
      expectedInflow,
      expectedOutflow,
      salesChange,
      expenseChange,
      paymentDelay,
      oneTimeCost,
    }),
    [openingCash, expectedInflow, expectedOutflow, salesChange, expenseChange, paymentDelay, oneTimeCost]
  );

  const difference = simulated.closing - baseline.closing;

  const runway = useMemo(
    () => buildCashRunway({
      projection: simulated,
      expectedInflow,
      expectedOutflow,
      salesChange,
      expenseChange,
    }),
    [simulated, expectedInflow, expectedOutflow, salesChange, expenseChange]
  );

  const exportReport = () => {
    const reportHtml = createReportHtml({
      scenario,
      openingCash,
      expectedInflow,
      expectedOutflow,
      safeLimit,
      salesChange,
      expenseChange,
      paymentDelay,
      oneTimeCost,
      baseline,
      simulated,
      difference,
      risk,
      insights: scenarioInsights,
      runway,
    });
    const reportWindow = window.open("", "_blank");
    if (!reportWindow) {
      window.alert("Please allow pop-ups for this site to export your simulation report.");
      return;
    }
    reportWindow.document.open();
    reportWindow.document.write(reportHtml);
    reportWindow.document.close();
  };

  // Risk is evaluated against every projected daily closing balance,
  // not only the final balance at the end of Month 3.
  const risk = useMemo(() => {
    const lowestBalance = Math.min(...simulated.days.map((day) => day.closing));
    const firstBreach = simulated.days.find((day) => day.closing < safeLimit);
    const hasNegativeBalance = simulated.days.some((day) => day.closing < 0);

    return {
      lowestBalance,
      firstBreachDay: firstBreach?.day ?? null,
      level: hasNegativeBalance ? "critical" : firstBreach ? "warning" : "safe",
      additionalCashNeeded: Math.max(0, safeLimit - lowestBalance),
    };
  }, [simulated, safeLimit]);

  const scenarioInsights = useMemo(() => {
    const insights = [];
    if (salesChange < 0) insights.push(`Sales are reduced by ${Math.abs(salesChange)}%, lowering the estimated daily sales/inflow assumption.`);
    else if (salesChange > 0) insights.push(`Sales are increased by ${salesChange}%, raising the estimated daily sales/inflow assumption.`);
    else insights.push("Sales are unchanged from the baseline assumption.");

    if (expenseChange > 0) insights.push(`Expenses are increased by ${expenseChange}%, which raises projected cash outflow.`);
    else if (expenseChange < 0) insights.push(`Expenses are reduced by ${Math.abs(expenseChange)}%, which lowers projected cash outflow.`);
    else insights.push("Expenses are unchanged from the baseline assumption.");

    if (paymentDelay > 0) insights.push(`A portion of expected daily inflow is shifted by ${paymentDelay} day(s), so less cash is received at the beginning of the projection.`);
    if (oneTimeCost > 0) insights.push(`A one-time cost of ${money(oneTimeCost)} is applied on Day 1.`);
    if (difference < 0) insights.push(`Together, these assumptions reduce the Month 3 closing balance by ${money(Math.abs(difference))} compared with the baseline.`);
    else if (difference > 0) insights.push(`Together, these assumptions increase the Month 3 closing balance by ${money(difference)} compared with the baseline.`);
    else insights.push("The scenario produces the same Month 3 closing balance as the baseline.");

    return insights;
  }, [salesChange, expenseChange, paymentDelay, oneTimeCost, difference]);

  const applyPreset = (name) => {
    const preset = presets[name];
    setScenario(name);
    setSalesChange(preset.salesChange);
    setExpenseChange(preset.expenseChange);
    setPaymentDelay(preset.paymentDelay);
    setOneTimeCost(preset.oneTimeCost);
  };

  const update = (setter) => (value) => {
    setter(value);
    setScenario("Custom");
  };

  return (
    <>
      <PageHeader title="Scenario simulator" description="Explore how hypothetical business events could affect available cash over the next three months." />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/70 bg-white/35 px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Activity size={16} className="text-[#5265a8]" />
          <span>{transactionCount ? `${transactionCount} saved transactions found. Baseline values below are editable planning assumptions.` : "Using editable demo planning assumptions. Connect transaction data in a later integration step."}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#edf1fa] px-3 py-1 text-[10px] font-bold text-ink">What-if analysis · 90-day model</span>
          <button type="button" onClick={exportReport} className="inline-flex items-center gap-2 rounded-xl bg-ink px-3 py-2 text-[11px] font-bold text-white shadow-sm transition hover:opacity-90">
            <Download size={14} /> Export report
          </button>
        </div>
      </div>

      <section className="glass-card mb-5 rounded-2xl p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-xl bg-[#edf1fa] p-3 text-ink"><SlidersHorizontal size={19} /></div>
          <div>
            <h2 className="font-['Manrope'] text-sm font-extrabold">Monthly financial assumptions</h2>
            <p className="mt-1 text-[11px] text-slate-400">Monthly estimates are distributed across days to support shorter chart ranges.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Opening cash", openingCash, setOpeningCash],
            ["Expected monthly inflow", expectedInflow, setExpectedInflow],
            ["Expected monthly outflow", expectedOutflow, setExpectedOutflow],
          ].map(([label, value, setter]) => (
            <label key={label} className="text-xs font-semibold text-slate-600">
              <TermLabel explanation={label === "Opening cash" ? "The cash available at the beginning of the projection." : label === "Expected monthly inflow" ? "Money the business expects to receive during a typical month." : "Money the business expects to pay during a typical month."}>{label}</TermLabel>
              <div className="mt-2 flex items-center rounded-xl border border-slate-200 bg-white/70 px-3">
                <span className="text-xs text-slate-400">₹</span>
                <input type="number" min="0" value={value} onChange={(event) => setter(Math.max(0, Number(event.target.value) || 0))} className="w-full bg-transparent px-2 py-3 text-sm font-bold text-ink outline-none" />
              </div>
            </label>
          ))}
          <label className="text-xs font-semibold text-slate-600">
            <TermLabel explanation="The minimum cash balance the business wants to keep available. A warning appears whenever a projected daily closing balance falls below this amount.">Minimum safe cash balance</TermLabel>
            <div className="mt-2 flex items-center rounded-xl border border-slate-200 bg-white/70 px-3">
              <span className="text-xs text-slate-400">₹</span>
              <input
                type="number"
                min="0"
                value={safeLimit}
                onChange={(event) => setSafeLimit(Math.max(0, Number(event.target.value) || 0))}
                className="w-full bg-transparent px-2 py-3 text-sm font-bold text-ink outline-none"
                aria-label="Minimum safe cash balance"
              />
            </div>
            <span className="mt-1 block text-[10px] font-normal text-slate-400">Your chosen minimum cash buffer.</span>
          </label>
        </div>
        <p className="mt-3 text-[10px] text-slate-400">These are editable demo assumptions, not verified business records. Monthly totals are spread evenly across 30 days in this illustrative model.</p>
      </section>

      <section className="glass-card mb-5 rounded-2xl p-5 sm:p-6">
        <h2 className="font-['Manrope'] text-sm font-extrabold text-ink">How the calculations work</h2>
        <p className="mt-1 text-[11px] text-slate-400">Expand a formula to see how the simulator calculates each result.</p>
        <div className="mt-3 space-y-2 text-xs text-slate-600">
          <details className="rounded-xl border border-slate-200 bg-white/60 p-3">
            <summary className="cursor-pointer font-bold text-ink">1. Adjusted daily sales / inflow assumption</summary>
            <p className="mt-2 leading-5">Monthly expected inflow is adjusted by the sales-change percentage, then divided across 30 days.</p>
            <p className="mt-2 rounded-lg bg-slate-50 p-2 font-semibold text-ink">(Expected monthly inflow × (1 + Sales change ÷ 100)) ÷ 30</p>
          </details>
          <details className="rounded-xl border border-slate-200 bg-white/60 p-3">
            <summary className="cursor-pointer font-bold text-ink">2. Adjusted daily expenses</summary>
            <p className="mt-2 leading-5">Monthly expected outflow is adjusted by the expense-change percentage, then divided across 30 days.</p>
            <p className="mt-2 rounded-lg bg-slate-50 p-2 font-semibold text-ink">(Expected monthly outflow × (1 + Expense change ÷ 100)) ÷ 30</p>
          </details>
          <details className="rounded-xl border border-slate-200 bg-white/60 p-3">
            <summary className="cursor-pointer font-bold text-ink">3. Payment delay</summary>
            <p className="mt-2 leading-5">The model shifts a portion of daily expected inflow forward by the selected delay. The shifted share is capped at 50% and is calculated as (Payment delay ÷ 30) × 50%.</p>
            <p className="mt-2 rounded-lg bg-slate-50 p-2 font-semibold text-ink">Daily cash received = on-time portion + delayed portion received</p>
          </details>
          <details className="rounded-xl border border-slate-200 bg-white/60 p-3">
            <summary className="cursor-pointer font-bold text-ink">4. Daily closing cash balance</summary>
            <p className="mt-2 leading-5">Each day's closing cash becomes the next day's opening cash. The one-time cost is included in Day 1 outflow.</p>
            <p className="mt-2 rounded-lg bg-slate-50 p-2 font-semibold text-ink">Closing cash = Opening cash + Cash inflow − Cash outflow</p>
          </details>
          <details className="rounded-xl border border-slate-200 bg-white/60 p-3">
            <summary className="cursor-pointer font-bold text-ink">5. Change compared with baseline</summary>
            <p className="mt-2 leading-5">The simulator subtracts the baseline Month 3 closing balance from the scenario Month 3 closing balance.</p>
            <p className="mt-2 rounded-lg bg-slate-50 p-2 font-semibold text-ink">Cash difference = Scenario closing cash − Baseline closing cash</p>
          </details>
          <details className="rounded-xl border border-slate-200 bg-white/60 p-3">
            <summary className="cursor-pointer font-bold text-ink">6. Safe-limit shortfall</summary>
            <p className="mt-2 leading-5">The additional cash needed is measured against the lowest projected daily closing balance.</p>
            <p className="mt-2 rounded-lg bg-slate-50 p-2 font-semibold text-ink">Additional cash needed = max(0, Safe limit − Lowest projected balance)</p>
          </details>
        </div>
        <p className="mt-3 text-[10px] leading-5 text-slate-400">These formulas describe this simplified 90-day demo model. Monthly assumptions are spread evenly across 30 days; actual transaction timing may produce different results.</p>
      </section>

      <section className="glass-card mb-5 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-['Manrope'] text-sm font-extrabold">Build your scenario</h2>
            <p className="mt-1 text-[11px] text-slate-400">Choose a preset or adjust each business event.</p>
          </div>
          <button onClick={() => applyPreset("Normal")} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-bold text-slate-500 hover:bg-white/70"><RotateCcw size={13} /> Reset</button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.keys(presets).map((name) => (
            <button key={name} onClick={() => applyPreset(name)} className={`rounded-xl px-4 py-2 text-xs font-bold transition ${scenario === name ? "bg-ink text-white shadow-md" : "border border-slate-200 bg-white/60 text-slate-600 hover:bg-white"}`}>
              {name} case
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <NumberControl label="Sales change" value={salesChange} onChange={update(setSalesChange)} min={-50} max={50} />
          <NumberControl label="Expense change" value={expenseChange} onChange={update(setExpenseChange)} min={-50} max={50} />
          <NumberControl label="Payment delay" value={paymentDelay} onChange={update(setPaymentDelay)} min={0} max={30} suffix="days" />
          <NumberControl label="One-time cost" value={oneTimeCost} onChange={update(setOneTimeCost)} min={0} max={500000} step={5000} suffix="₹" />
        </div>
        <p className="mt-3 text-[10px] leading-5 text-slate-400">Delay assumption: up to 50% of daily expected inflow is shifted by the selected number of days. Monthly totals are spread evenly across 30 days for this demo.</p>
      </section>

      <div className="mb-3 flex items-center gap-2"><Sparkles size={17} className="text-[#5265a8]" /><h2 className="font-['Manrope'] text-sm font-extrabold text-ink">Simulation results</h2></div>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ResultCard title="Baseline closing cash" value={money(baseline.closing)} note="End of Month 3" />
        <ResultCard title="Scenario closing cash" value={money(simulated.closing)} note={scenario === "Custom" ? "Custom assumptions" : `${scenario} case`} tone={simulated.closing >= 0 ? "positive" : "warning"} />
        <ResultCard title="Change in cash" value={`${difference >= 0 ? "+" : "−"}${money(Math.abs(difference))}`} note="Compared with baseline" tone={difference >= 0 ? "positive" : "warning"} />
        <ResultCard title="Scenario total outflow" value={money(simulated.totalOutflow)} note="Across three months" />
      </div>

      <section className={`mb-5 rounded-2xl border p-5 sm:p-6 ${
        risk.level === "critical"
          ? "border-rose-200 bg-rose-50/80"
          : risk.level === "warning"
            ? "border-amber-200 bg-amber-50/80"
            : "border-emerald-200 bg-emerald-50/70"
      }`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className={`rounded-xl p-2.5 ${
              risk.level === "critical"
                ? "bg-rose-100 text-rose-700"
                : risk.level === "warning"
                  ? "bg-amber-100 text-amber-700"
                  : "bg-emerald-100 text-emerald-700"
            }`}>
              {risk.level === "safe" ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
            </div>
            <div>
              <h2 className="font-['Manrope'] text-sm font-extrabold text-ink">Cash safety monitor</h2>
              <p className={`mt-1 text-xs font-semibold ${
                risk.level === "critical"
                  ? "text-rose-700"
                  : risk.level === "warning"
                    ? "text-amber-700"
                    : "text-emerald-700"
              }`}>
                {risk.level === "critical"
                  ? "Critical: projected cash becomes negative."
                  : risk.level === "warning"
                    ? "Warning: projected cash falls below your safe limit."
                    : "Safe: projected cash stays at or above your safe limit."}
              </p>
            </div>
          </div>
          <span className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide ${
            risk.level === "critical"
              ? "bg-rose-100 text-rose-700"
              : risk.level === "warning"
                ? "bg-amber-100 text-amber-700"
                : "bg-emerald-100 text-emerald-700"
          }`}>
            {risk.level === "critical" ? "Critical risk" : risk.level === "warning" ? "Below safe limit" : "Within safe limit"}
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/70 bg-white/65 p-3">
            <p className="text-[10px] font-semibold text-slate-500">Minimum safe balance</p>
            <p className="mt-1 text-base font-extrabold text-ink">{money(safeLimit)}</p>
          </div>
          <div className="rounded-xl border border-white/70 bg-white/65 p-3">
            <p className="text-[10px] font-semibold text-slate-500">Lowest projected balance</p>
            <p className={`mt-1 text-base font-extrabold ${risk.lowestBalance < 0 ? "text-rose-700" : "text-ink"}`}>{money(risk.lowestBalance)}</p>
          </div>
          <div className="rounded-xl border border-white/70 bg-white/65 p-3">
            <p className="text-[10px] font-semibold text-slate-500">First safe-limit breach</p>
            <p className="mt-1 text-base font-extrabold text-ink">{risk.firstBreachDay ? `Day ${risk.firstBreachDay}` : "No breach"}</p>
          </div>
        </div>
        {risk.level !== "safe" && (
          <p className="mt-3 rounded-xl border border-white/70 bg-white/65 p-3 text-xs leading-5 text-slate-700">
            {risk.level === "critical"
              ? <>The projected balance becomes negative during the 90-day period. Based on the lowest projected balance, an additional <strong>{money(risk.additionalCashNeeded)}</strong> would be needed to bring that low point up to your selected safe limit.</>
              : <>The projected balance first falls below your safe limit on Day {risk.firstBreachDay}. An additional <strong>{money(risk.additionalCashNeeded)}</strong> would bring the lowest projected balance up to your selected safe limit.</>}
          </p>
        )}
        <p className="mt-2 text-[10px] leading-5 text-slate-500">
          Risk is checked against each day's estimated closing balance. Day numbers are relative to the start of this 90-day demo projection, not calendar dates.
        </p>
      </section>

      <section className="glass-card mb-5 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-[#5265a8]" />
          <h2 className="font-['Manrope'] text-sm font-extrabold text-ink">Scenario insights</h2>
        </div>
        <p className="mt-1 text-[11px] text-slate-400">A plain-language explanation of the assumptions and their effect on projected cash.</p>
        <ul className="mt-3 space-y-2">
          {scenarioInsights.map((insight, index) => (
            <li key={index} className="flex items-start gap-2 rounded-lg bg-white/60 p-3 text-xs leading-5 text-slate-600">
              <span className="mt-0.5 font-extrabold text-[#5265a8]">•</span>
              <span>{insight}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[10px] leading-5 text-slate-400">Insights are generated from the scenario inputs and arithmetic results; they are rule-based explanations, not AI-generated predictions or financial advice.</p>
      </section>

      <CashRunwayCard runway={runway} />

      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <ComparisonChart baseline={baseline} simulated={simulated} selectedRange={selectedRange} onRangeChange={setSelectedRange} />
        <section className="glass-card rounded-2xl p-5 sm:p-6">
          <h2 className="font-['Manrope'] text-sm font-extrabold text-ink">What changed?</h2>
          <div className="mt-4 space-y-3 text-xs text-slate-600">
            <div className="flex items-start gap-2"><TrendingUp size={15} className="mt-0.5 shrink-0 text-emerald-600" /><p>Scenario inflow received over three months: <strong className="text-ink">{money(simulated.totalInflow)}</strong> <span className="text-slate-400">(baseline {money(baseline.totalInflow)})</span></p></div>
            <div className="flex items-start gap-2"><TrendingDown size={15} className="mt-0.5 shrink-0 text-orange-600" /><p>Scenario outflow over three months: <strong className="text-ink">{money(simulated.totalOutflow)}</strong> <span className="text-slate-400">(baseline {money(baseline.totalOutflow)})</span></p></div>
            <div className="rounded-xl bg-white/60 p-3 leading-5">
              {simulated.closing < 0 ? <><AlertTriangle size={15} className="mr-1 inline text-orange-600" /><strong className="text-orange-700">Potential cash shortfall.</strong> Under these assumptions, the projected cash balance is negative at the end of Month 3.</> : <><CheckCircle2 size={15} className="mr-1 inline text-emerald-600" /><strong className="text-emerald-700">Positive projected cash.</strong> The scenario leaves an estimated positive cash balance at the end of Month 3.</>}
            </div>
            {simulated.deferredBeyondHorizon > 0 && (
              <p className="rounded-xl border border-orange-100 bg-orange-50/70 p-3 leading-5 text-orange-800">
                <strong>{money(simulated.deferredBeyondHorizon)}</strong> is deferred beyond the three-month window and is not included in the projected cash received during this period.
              </p>
            )}
            <p className="text-[10px] leading-5 text-slate-400">This is a simplified arithmetic scenario tool, not an AI prediction, credit decision, or financial recommendation.</p>
          </div>
        </section>
      </div>

      <section className="glass-card mt-5 overflow-hidden rounded-2xl p-5 sm:p-6">
        <h2 className="font-['Manrope'] text-sm font-extrabold text-ink">Monthly breakdown</h2>
        <p className="mt-1 text-[11px] text-slate-400">See how the cash balance changes month by month.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="text-[10px] uppercase tracking-wide text-slate-400">
              <tr>
                <th className="pb-3 pr-3">Period</th>
                <th className="pb-3 pr-3">Opening cash</th>
                <th className="pb-3 pr-3">Cash received</th>
                <th className="pb-3 pr-3">Cash spent</th>
                <th className="pb-3">Closing cash</th>
              </tr>
            </thead>
            <tbody className="text-slate-600">
              {simulated.months.map((month) => (
                <tr key={month.name} className="border-t border-slate-100">
                  <td className="py-3 pr-3 font-bold text-ink">{month.name}</td>
                  <td className="py-3 pr-3">{money(month.opening)}</td>
                  <td className="py-3 pr-3">{money(month.inflow)}</td>
                  <td className="py-3 pr-3">{money(month.outflow)}</td>
                  <td className={`py-3 font-bold ${month.closing < 0 ? "text-orange-700" : "text-ink"}`}>{money(month.closing)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
