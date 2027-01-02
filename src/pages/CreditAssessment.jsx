import { useState, useEffect } from "react";
import PageHeader from "../components/PageHeader";
import {
  Activity,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  CreditCard,
  Droplets,
  AlertTriangle,
  Lightbulb,
  ChevronRight,
  Sparkles,
  RefreshCw,
  Save,
  History,
  FileText,
  Loader2,
  BarChart3,
  CheckCircle2,
  Info,
  Eye,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

const indicatorConfig = [
  {
    title: "Revenue Consistency",
    description: "Stability of business revenue over time",
    icon: TrendingUp,
  },
  {
    title: "Expense-to-Revenue Ratio",
    description: "Business expenses relative to revenue",
    icon: Receipt,
  },
  {
    title: "Cash-Flow Stability",
    description: "Consistency of business cash flow",
    icon: Activity,
  },
  {
    title: "Payment History",
    description: "Consistency of payment behaviour",
    icon: CreditCard,
  },
  {
    title: "Outstanding Receivables",
    description: "Quality of pending customer collections",
    icon: Wallet,
  },
  {
    title: "Liquidity",
    description: "Ability to meet short-term obligations",
    icon: Droplets,
  },
];

export default function CreditAssessment() {
  const [assessment, setAssessment] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [openingCash, setOpeningCash] = useState("");
  const [demoMode, setDemoMode] = useState(false);

  // History details
  const [selectedHistory, setSelectedHistory] = useState(null);
  const [historyDetails, setHistoryDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Comparison
  const [comparison, setComparison] = useState(null);
  const [comparisonLoading, setComparisonLoading] = useState(false);
  const [comparisonError, setComparisonError] = useState("");

  // Demo Data
  const loadDemoData = () => {
    setDemoMode(true);
    setError("");
    setSuccess("");
    setSelectedHistory(null);
    setHistoryDetails(null);

    const demoIndicators = [
      {
        name: "Revenue Consistency",
        score: 85,
        weight: 20,
        status: "Good",
        explanation:
          "Sample business revenue shows consistent growth over the evaluated period.",
        data_quality: {
          ready: true,
          message: "Sufficient sample revenue records are available.",
          available_data: "12 months of sample revenue",
          required_data: "Monthly revenue records",
        },
      },
      {
        name: "Expense-to-Revenue Ratio",
        score: 78,
        weight: 20,
        status: "Good",
        explanation:
          "Sample business expenses are reasonably controlled compared to revenue.",
        data_quality: {
          ready: true,
          message: "Sample income and expense records are available.",
          available_data: "Income and expense records",
          required_data: "Completed income and expense records",
        },
      },
      {
        name: "Cash-Flow Stability",
        score: 82,
        weight: 20,
        status: "Good",
        explanation:
          "Sample cash flow remains relatively stable across the evaluated months.",
        data_quality: {
          ready: true,
          message: "Sample monthly cash flow information is available.",
          available_data: "Monthly cash flow records",
          required_data: "Income and expense history",
        },
      },
      {
        name: "Payment History",
        score: 90,
        weight: 15,
        status: "Good",
        explanation:
          "The sample business demonstrates a consistent payment record.",
        data_quality: {
          ready: true,
          message: "Sample completed payment records are available.",
          available_data: "Payment records",
          required_data: "Completed payment history",
        },
      },
      {
        name: "Outstanding Receivables",
        score: 75,
        weight: 15,
        status: "Moderate",
        explanation:
          "Most sample customer receivables are manageable, but some collections need follow-up.",
        data_quality: {
          ready: true,
          message: "Sample receivables information is available.",
          available_data: "Customer payment records",
          required_data: "Outstanding receivables records",
        },
      },
      {
        name: "Liquidity",
        score: 80,
        weight: 10,
        status: "Good",
        explanation:
          "The sample business has a reasonable short-term liquidity position.",
        data_quality: {
          ready: true,
          message: "Sample opening cash and transaction data are available.",
          available_data: "Opening cash and cash flow records",
          required_data: "Opening cash balance and transactions",
        },
      },
    ];

    const contributions = [17, 15.6, 16.4, 13.5, 11.25, 8];

    const breakdownIndicators = demoIndicators.map((item, index) => ({
      name: item.name,
      score: item.score,
      original_weight: item.weight,
      normalized_weight_percent: item.weight,
      weighted_contribution: contributions[index],
      included_in_overall_score: true,
      status: item.status,
    }));

    setAssessment({
      overall_score: 81.75,
      rating: "Good",
      assessment_date: "2027-01-01",
      available_indicators: 6,
      indicators: demoIndicators,
      score_breakdown: {
        overall_score: 81.75,
        original_total_weight: 100,
        available_weight: 100,
        missing_weight: 0,
        calculation_method:
          "Weighted average of six illustrative sample financial indicators.",
        indicators: breakdownIndicators,
      },
      data_quality_summary: {
        ready: 6,
        missing: 0,
        total: 6,
      },
      risks: [
        "Some customer receivables may require faster collection follow-up.",
        "Business expenses should be monitored regularly to maintain profitability.",
        "Cash reserves should be reviewed periodically to support short-term obligations.",
      ],
      recommendations: [
        "Maintain consistent monthly revenue records.",
        "Monitor expenses and review the expense-to-revenue ratio regularly.",
        "Follow up on overdue customer payments to improve receivables.",
        "Maintain sufficient cash reserves for short-term business obligations.",
        "Review financial performance every month.",
      ],
      disclaimer:
        "This is illustrative demo data for presentation purposes only. It is not an actual financial assessment, official credit score, credit bureau rating or lending approval decision.",
    });
  };

  const fetchAssessment = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/credit-assessment`);

      if (!response.ok) {
        throw new Error("Unable to load credit assessment.");
      }

      const data = await response.json();
      setAssessment(data);
      setDemoMode(false);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await fetch(
        `${API_URL}/credit-assessment/history`
      );

      if (!response.ok) {
        throw new Error("Unable to load assessment history.");
      }

      const data = await response.json();
      const records = data.history || [];

      setHistory(records);

      if (records.length >= 2) {
        fetchComparison();
      } else {
        setComparison(null);
        setComparisonError(
          "At least two saved assessments are required for comparison."
        );
      }
    } catch (err) {
      console.error("History error:", err);
    }
  };

  const fetchComparison = async () => {
    setComparisonLoading(true);
    setComparisonError("");

    try {
      const response = await fetch(
        `${API_URL}/credit-assessment/compare`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to compare assessments."
        );
      }

      setComparison(data);
    } catch (err) {
      setComparison(null);
      setComparisonError(
        err.message || "Comparison is not available."
      );
    } finally {
      setComparisonLoading(false);
    }
  };

  const viewHistoryDetails = async (assessmentId) => {
    setSelectedHistory(assessmentId);
    setHistoryDetails(null);
    setDetailsLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/credit-assessment/history/${assessmentId}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load assessment details."
        );
      }

      setHistoryDetails(data);
    } catch (err) {
      setError(err.message || "Unable to load history details.");
      setSelectedHistory(null);
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeHistoryDetails = () => {
    setSelectedHistory(null);
    setHistoryDetails(null);
  };

  const saveAssessment = async () => {
    if (demoMode) {
      setError(
        "Demo data cannot be saved to assessment history. Load real data first."
      );
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const query = openingCash.trim()
        ? `?opening_cash=${encodeURIComponent(openingCash)}`
        : "";

      const response = await fetch(
        `${API_URL}/credit-assessment/assess${query}`,
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to save assessment."
        );
      }

      setAssessment(data.assessment);
      setSuccess("Assessment saved successfully.");

      await fetchHistory();
    } catch (err) {
      setError(err.message || "Unable to save assessment.");
    } finally {
      setSaving(false);
    }
  };

  const fetchReport = async () => {
    if (demoMode) {
      setError(
        "Download report is available for saved real assessments only."
      );
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/credit-assessment/report`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Report not available.");
      }

      const blob = new Blob(
        [JSON.stringify(data, null, 2)],
        { type: "application/json" }
      );

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "credit-assessment-report.json";
      link.click();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    fetchAssessment();
    fetchHistory();
  }, []);

  const getStatus = (score) => {
    if (score === null || score === undefined) {
      return "Insufficient Data";
    }
    if (score >= 80) return "Good";
    if (score >= 60) return "Moderate";
    return "Needs attention";
  };

  const formatNumber = (value, decimals = 2) => {
    if (
      value === null ||
      value === undefined ||
      Number.isNaN(Number(value))
    ) {
      return "--";
    }

    return Number(value).toFixed(decimals);
  };

  const getChangeColor = (change) => {
    if (change > 0) return "text-emerald-600";
    if (change < 0) return "text-red-600";
    return "text-slate-500";
  };

  const getChangeIcon = (change) => {
    if (change > 0) return ArrowUpRight;
    if (change < 0) return ArrowDownRight;
    return Minus;
  };

  const score = assessment?.overall_score;
  const breakdown = assessment?.score_breakdown;
  const breakdownIndicators = breakdown?.indicators || [];

  const readinessCount = indicatorConfig.filter((config) => {
    const indicator = assessment?.indicators?.find(
      (item) => item.name === config.title
    );

    return (
      indicator?.data_quality?.ready ??
      (indicator?.score !== null &&
        indicator?.score !== undefined)
    );
  }).length;

  const comparisonCurrent =
    comparison?.current_assessment ||
    comparison?.current ||
    comparison?.latest_assessment ||
    {};

  const comparisonPrevious =
    comparison?.previous_assessment ||
    comparison?.previous ||
    comparison?.previous_record ||
    {};

  const comparisonIndicators = comparison?.indicators || [];

  const currentComparisonScore =
    comparison?.current_score ??
    comparisonCurrent?.score ??
    comparisonCurrent?.overall_score;

  const previousComparisonScore =
    comparison?.previous_score ??
    comparisonPrevious?.score ??
    comparisonPrevious?.overall_score;

  const overallChange =
    comparison?.score_change ??
    comparison?.overall_change ??
    (
      currentComparisonScore !== undefined &&
      previousComparisonScore !== undefined
        ? Number(currentComparisonScore) -
          Number(previousComparisonScore)
        : null
    );

  const detailAssessment =
    historyDetails?.assessment || historyDetails || {};

  const detailIndicators =
    historyDetails?.indicators ||
    detailAssessment?.indicators ||
    [];

  const detailBreakdown =
    historyDetails?.score_breakdown ||
    detailAssessment?.score_breakdown;

  const detailRisks =
    historyDetails?.risks ||
    detailAssessment?.risks ||
    [];

  const detailRecommendations =
    historyDetails?.recommendations ||
    detailAssessment?.recommendations ||
    [];

  return (
    <>
      <PageHeader
        title="Credit Assessment"
        description="Evaluate business financial health and credit readiness."
      />

      <div className="space-y-6">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-700">
            {success}
          </div>
        )}

        {/* Financial Health Overview */}
        <section className="glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-['Manrope'] text-base font-extrabold text-ink">
                Financial Health Overview
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                {demoMode
                  ? "Illustrative sample data for demonstration purposes."
                  : "Real financial data from your business database."}
              </p>

              {demoMode && (
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1.5 text-[10px] font-bold text-amber-800">
                  <Info size={12} />
                  DEMO MODE — SAMPLE DATA ONLY
                </span>
              )}
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-bold text-blue-700">
              Internal Assessment
            </span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
              <Loader2 className="animate-spin" size={18} />
              Loading assessment...
            </div>
          ) : (
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div className="rounded-xl bg-white/70 p-5">
                <p className="text-xs font-semibold text-slate-500">
                  Overall Financial Health Score
                </p>

                <div className="mt-3 flex items-end gap-2">
                  <span className="font-['Manrope'] text-5xl font-extrabold text-ink">
                    {score ?? "--"}
                  </span>
                  <span className="mb-1 text-sm text-slate-400">
                    /100
                  </span>
                </div>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{
                      width: `${Math.min(100, Math.max(0, score ?? 0))}%`,
                    }}
                  />
                </div>

                <p className="mt-3 text-xs font-semibold text-emerald-600">
                  {assessment?.rating || "Insufficient Data"}
                </p>

                <p className="mt-1 text-[10px] text-slate-400">
                  {demoMode
                    ? "Illustrative sample score, not actual business data."
                    : "Based on available completed financial records."}
                </p>
              </div>

              <div className="flex flex-col justify-center rounded-xl bg-white/70 p-5">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={19} className="text-accent" />
                  <h3 className="text-sm font-extrabold text-ink">
                    Assessment Summary
                  </h3>
                </div>

                <p className="mt-3 text-xs leading-6 text-slate-500">
                  This assessment evaluates revenue consistency,
                  expenses, cash flow, payment behaviour,
                  receivables and liquidity.
                </p>

                <div className="mt-4 flex items-center gap-2 text-[10px] font-semibold text-slate-500">
                  <Sparkles size={14} className="text-accent" />
                  {assessment?.available_indicators ?? 0} of 6 indicators evaluated
                </div>

                <p className="mt-2 text-[10px] text-slate-400">
                  Assessment date: {assessment?.assessment_date || "--"}
                </p>
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-end gap-3">
            <div className="flex-1">
              <label className="mb-2 block text-xs font-semibold text-slate-600">
                Opening Cash Balance (Optional)
              </label>

              <input
                type="number"
                min="0"
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value)}
                placeholder="Enter opening cash balance"
                disabled={demoMode}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-accent disabled:opacity-50"
              />

              <p className="mt-1 text-[10px] text-slate-400">
                Enter the cash balance at the beginning of the transaction period, not today's balance.
              </p>
            </div>

            <button
              onClick={loadDemoData}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
            >
              <Sparkles size={15} />
              Load Demo Data
            </button>

            {demoMode && (
              <button
                onClick={fetchAssessment}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-700 hover:bg-amber-100 disabled:opacity-50"
              >
                <RefreshCw size={15} />
                Back to Real Data
              </button>
            )}

            <button
              onClick={fetchAssessment}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={15} />
              Refresh
            </button>

            <button
              onClick={saveAssessment}
              disabled={saving || loading || demoMode}
              title={
                demoMode
                  ? "Demo data cannot be saved"
                  : "Save real assessment"
              }
              className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Save size={15} />
              )}
              {demoMode ? "Demo Cannot Be Saved" : "Save Assessment"}
            </button>
          </div>
        </section>

        {/* Data Quality & Readiness */}
        <section className="glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-['Manrope'] text-base font-extrabold text-ink">
                Data Quality & Readiness
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Check available information and identify missing financial data.
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-bold text-blue-700">
              {readinessCount}/6 Indicators Ready
            </span>
          </div>

          {assessment?.data_quality_summary && (
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-emerald-50 p-3 text-center">
                <p className="text-lg font-extrabold text-emerald-700">
                  {assessment.data_quality_summary.ready ?? readinessCount}
                </p>
                <p className="text-[9px] font-semibold text-emerald-700">
                  Ready
                </p>
              </div>

              <div className="rounded-xl bg-amber-50 p-3 text-center">
                <p className="text-lg font-extrabold text-amber-700">
                  {assessment.data_quality_summary.missing ?? 6 - readinessCount}
                </p>
                <p className="text-[9px] font-semibold text-amber-700">
                  Missing
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 p-3 text-center">
                <p className="text-lg font-extrabold text-blue-700">
                  {assessment.data_quality_summary.total ?? 6}
                </p>
                <p className="text-[9px] font-semibold text-blue-700">
                  Total
                </p>
              </div>
            </div>
          )}

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {indicatorConfig.map((config) => {
              const indicator = assessment?.indicators?.find(
                (item) => item.name === config.title
              );

              const quality = indicator?.data_quality;

              const isReady =
                quality?.ready ??
                (indicator?.score !== null &&
                  indicator?.score !== undefined);

              const message =
                quality?.message ||
                indicator?.explanation ||
                "Waiting for assessment data.";

              return (
                <div
                  key={config.title}
                  className="rounded-xl border border-slate-200 bg-white/70 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-ink">
                        {config.title}
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        {config.description}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold ${
                        isReady
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {isReady ? "Ready" : "Needs Data"}
                    </span>
                  </div>

                  <div className="mt-3 rounded-lg bg-slate-50 p-3">
                    <p className="text-[10px] font-bold text-slate-600">
                      Data Quality Details
                    </p>

                    <p className="mt-2 text-[10px] leading-5 text-slate-600">
                      {message}
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-[9px] font-semibold text-slate-400">
                          Available Data
                        </p>

                        <p className="mt-1 text-[10px] font-bold text-slate-700">
                          {quality?.available_data || "Not available"}
                        </p>
                      </div>

                      <div>
                        <p className="text-[9px] font-semibold text-slate-400">
                          Required Data
                        </p>

                        <p className="mt-1 text-[10px] font-bold text-slate-700">
                          {quality?.required_data || "Not specified"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
            <p className="text-xs font-bold text-blue-800">
              Important Data Note
            </p>

            <p className="mt-1 text-[10px] leading-5 text-blue-700">
              {demoMode
                ? "All six indicators currently display illustrative sample data. This data is not stored in your business database."
                : "Demo transactions are excluded from credit assessment. Add real completed business transactions and payment records to improve assessment readiness. Opening cash balance is required for liquidity evaluation."}
            </p>
          </div>
        </section>

        {/* Financial Indicators */}
        <section>
          <div className="mb-4">
            <h2 className="font-['Manrope'] text-base font-extrabold text-ink">
              Financial Health Indicators
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Six indicators calculated from business records.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {indicatorConfig.map((config) => {
              const item = assessment?.indicators?.find(
                (indicator) => indicator.name === config.title
              );

              const Icon = config.icon;
              const itemScore = item?.score;
              const status = getStatus(itemScore);

              return (
                <div
                  key={config.title}
                  className="glass-card rounded-2xl p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8edf8] text-accent">
                      <Icon size={19} />
                    </div>

                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-bold text-slate-600">
                      {status}
                    </span>
                  </div>

                  <h3 className="mt-4 text-sm font-extrabold text-ink">
                    {config.title}
                  </h3>

                  <p className="mt-1 min-h-8 text-[10px] leading-5 text-slate-400">
                    {config.description}
                  </p>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">
                      Indicator score
                    </span>

                    <span className="text-sm font-extrabold text-ink">
                      {itemScore ?? "--"}
                      {itemScore !== null && itemScore !== undefined
                        ? "/100"
                        : ""}
                    </span>
                  </div>

                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{
                        width: `${itemScore ?? 0}%`,
                      }}
                    />
                  </div>

                  <p className="mt-3 text-[10px] leading-5 text-slate-500">
                    {item?.explanation || "Waiting for assessment data."}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Score Breakdown */}
        <section className="glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 size={19} className="text-accent" />
                <h2 className="font-['Manrope'] text-base font-extrabold text-ink">
                  Score Breakdown
                </h2>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                Understand how each indicator contributes to your overall score.
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-bold text-blue-700">
              Weighted Analysis
            </span>
          </div>

          {!breakdown ? (
            <div className="mt-5 rounded-xl border border-amber-100 bg-amber-50 p-4">
              <p className="text-xs font-semibold text-amber-800">
                Score breakdown is not available.
              </p>
              <p className="mt-1 text-[10px] leading-5 text-amber-700">
                Please ensure the updated backend is running and refresh the assessment.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-[10px] font-semibold text-slate-500">
                    Original Weight
                  </p>
                  <p className="mt-2 text-xl font-extrabold text-ink">
                    {formatNumber(breakdown.original_total_weight, 0)}%
                  </p>
                </div>

                <div className="rounded-xl bg-emerald-50 p-4">
                  <p className="text-[10px] font-semibold text-emerald-700">
                    Available Weight
                  </p>
                  <p className="mt-2 text-xl font-extrabold text-emerald-700">
                    {formatNumber(breakdown.available_weight, 0)}%
                  </p>
                </div>

                <div className="rounded-xl bg-amber-50 p-4">
                  <p className="text-[10px] font-semibold text-amber-700">
                    Missing Weight
                  </p>
                  <p className="mt-2 text-xl font-extrabold text-amber-700">
                    {formatNumber(breakdown.missing_weight, 0)}%
                  </p>
                </div>

                <div className="rounded-xl bg-blue-50 p-4">
                  <p className="text-[10px] font-semibold text-blue-700">
                    Overall Score
                  </p>
                  <p className="mt-2 text-xl font-extrabold text-blue-700">
                    {breakdown.overall_score ?? "--"}/100
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                <Info size={17} className="mt-0.5 shrink-0 text-blue-700" />

                <div>
                  <p className="text-xs font-bold text-blue-800">
                    How is the score calculated?
                  </p>

                  <p className="mt-1 text-[10px] leading-5 text-blue-700">
                    {breakdown.calculation_method ||
                      "The overall score is calculated using a weighted average of available indicators."}
                  </p>

                  <p className="mt-2 text-[10px] leading-5 text-blue-700">
                    Available indicator weights are proportionally normalized
                    to calculate the overall score. Indicators with insufficient
                    data are excluded from the calculation and their original
                    weights are shown separately as missing weight.
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <h3 className="text-sm font-extrabold text-ink">
                  Indicator-wise Contribution
                </h3>

                <p className="mt-1 text-[10px] text-slate-500">
                  Original weight, adjusted weight and score contribution for each indicator.
                </p>
              </div>

              <div className="mt-4 space-y-3">
                {indicatorConfig.map((config) => {
                  const item = breakdownIndicators.find(
                    (indicator) => indicator.name === config.title
                  );

                  const Icon = config.icon;
                  const itemScore = item?.score;
                  const included = item?.included_in_overall_score === true;

                  return (
                    <div
                      key={config.title}
                      className="rounded-xl border border-slate-200 bg-white/70 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e8edf8] text-accent">
                            <Icon size={17} />
                          </div>

                          <div>
                            <p className="text-xs font-bold text-ink">
                              {config.title}
                            </p>

                            <p className="mt-1 text-[10px] text-slate-400">
                              {config.description}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${
                            included
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {included ? "Included" : "Insufficient Data"}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div>
                          <p className="text-[9px] font-semibold text-slate-400">
                            Indicator Score
                          </p>
                          <p className="mt-1 text-sm font-extrabold text-ink">
                            {itemScore ?? "--"}
                            {itemScore !== null && itemScore !== undefined
                              ? "/100"
                              : ""}
                          </p>
                        </div>

                        <div>
                          <p className="text-[9px] font-semibold text-slate-400">
                            Original Weight
                          </p>
                          <p className="mt-1 text-sm font-extrabold text-ink">
                            {formatNumber(item?.original_weight, 0)}%
                          </p>
                        </div>

                        <div>
                          <p className="text-[9px] font-semibold text-slate-400">
                            Normalized Weight
                          </p>
                          <p className="mt-1 text-sm font-extrabold text-ink">
                            {included
                              ? `${formatNumber(item?.normalized_weight_percent)}%`
                              : "--"}
                          </p>
                        </div>

                        <div>
                          <p className="text-[9px] font-semibold text-slate-400">
                            Score Contribution
                          </p>
                          <p className="mt-1 text-sm font-extrabold text-accent">
                            {included
                              ? formatNumber(item?.weighted_contribution)
                              : "--"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-accent transition-all"
                          style={{
                            width: `${itemScore ?? 0}%`,
                          }}
                        />
                      </div>

                      <p className="mt-2 text-[9px] text-slate-400">
                        {included
                          ? "This indicator contributes to the overall financial health score."
                          : "This indicator is excluded until sufficient financial data is available."}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
                <div>
                  <p className="text-xs font-bold text-ink">
                    Final Weighted Score
                  </p>
                  <p className="mt-1 text-[10px] text-slate-500">
                    Sum of available indicator contributions.
                  </p>
                </div>

                <p className="text-xl font-extrabold text-accent">
                  {formatNumber(
                    breakdownIndicators.reduce(
                      (total, item) =>
                        total +
                        (item.included_in_overall_score
                          ? Number(item.weighted_contribution || 0)
                          : 0),
                      0
                    )
                  )}
                  /100
                </p>
              </div>

              <div className="mt-4 flex items-start gap-2">
                <CheckCircle2
                  size={15}
                  className="mt-0.5 shrink-0 text-emerald-600"
                />
                <p className="text-[10px] leading-5 text-slate-500">
                  Missing indicators are not automatically assigned zero.
                  Their weights are excluded from the weighted calculation
                  and reported separately.
                </p>
              </div>
            </>
          )}
        </section>

        {/* Risk Evaluation */}
        <section className="glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <AlertTriangle size={19} className="text-amber-500" />

            <h2 className="font-['Manrope'] text-base font-extrabold text-ink">
              Risk Evaluation
            </h2>
          </div>

          <div className="mt-4 space-y-3">
            {(assessment?.risks || []).map((risk, index) => (
              <div
                key={index}
                className="rounded-xl border border-amber-100 bg-amber-50/70 p-4"
              >
                <p className="text-xs leading-5 text-amber-800">
                  {risk}
                </p>
              </div>
            ))}

            {(!assessment?.risks || assessment.risks.length === 0) && (
              <p className="text-xs text-slate-400">
                No risk information available yet.
              </p>
            )}
          </div>
        </section>

        {/* Recommendations */}
        <section className="glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Lightbulb size={19} className="text-accent" />

            <h2 className="font-['Manrope'] text-base font-extrabold text-ink">
              Improvement Recommendations
            </h2>
          </div>

          <div className="mt-4 space-y-3">
            {(assessment?.recommendations || []).map(
              (recommendation, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 rounded-xl bg-white/70 p-3"
                >
                  <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e8edf8] text-accent">
                    <ChevronRight size={15} />
                  </div>

                  <p className="text-xs leading-5 text-slate-600">
                    {recommendation}
                  </p>
                </div>
              )
            )}

            {(!assessment?.recommendations ||
              assessment.recommendations.length === 0) && (
              <p className="text-xs text-slate-400">
                No recommendations available yet.
              </p>
            )}
          </div>
        </section>

        {/* Assessment Comparison */}
        <section className="glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <BarChart3 size={19} className="text-accent" />
                <h2 className="font-['Manrope'] text-base font-extrabold text-ink">
                  Assessment Comparison
                </h2>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                Compare your latest assessment with the previous saved assessment.
              </p>
            </div>

            <button
              onClick={fetchComparison}
              disabled={comparisonLoading || history.length < 2}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              {comparisonLoading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <RefreshCw size={14} />
              )}
              Refresh Comparison
            </button>
          </div>

          {comparisonLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500">
              <Loader2 size={16} className="animate-spin" />
              Comparing assessments...
            </div>
          ) : comparison ? (
            <>
              <div className="mt-5 grid gap-3 md:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-[10px] font-semibold text-slate-500">
                    Previous Score
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-ink">
                    {previousComparisonScore ?? "--"}
                    <span className="text-xs text-slate-400">/100</span>
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Previous assessment
                  </p>
                </div>

                <div className="rounded-xl bg-blue-50 p-4">
                  <p className="text-[10px] font-semibold text-blue-700">
                    Latest Score
                  </p>
                  <p className="mt-2 text-2xl font-extrabold text-blue-700">
                    {currentComparisonScore ?? "--"}
                    <span className="text-xs text-blue-400">/100</span>
                  </p>
                  <p className="mt-1 text-[10px] text-blue-500">
                    Latest assessment
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-[10px] font-semibold text-slate-500">
                    Overall Score Change
                  </p>

                  <div className={`mt-2 flex items-center gap-1 text-2xl font-extrabold ${getChangeColor(overallChange)}`}>
                    {overallChange > 0 ? "+" : ""}
                    {formatNumber(overallChange)}
                    {overallChange > 0 ? (
                      <TrendingUp size={20} />
                    ) : overallChange < 0 ? (
                      <TrendingDown size={20} />
                    ) : (
                      <Minus size={20} />
                    )}
                  </div>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Change in points
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <h3 className="text-sm font-extrabold text-ink">
                  Indicator-wise Comparison
                </h3>
                <p className="mt-1 text-[10px] text-slate-500">
                  See how each financial indicator changed between assessments.
                </p>
              </div>

              <div className="mt-4 space-y-3">
                {indicatorConfig.map((config) => {
                  const item = comparisonIndicators.find(
                    (indicator) => indicator.name === config.title
                  );

                  const previousScore =
                    item?.previous_score ??
                    item?.previous ??
                    null;

                  const currentScore =
                    item?.current_score ??
                    item?.current ??
                    null;

                  const change =
                    item?.change ??
                    (
                      currentScore !== null &&
                      previousScore !== null
                        ? Number(currentScore) - Number(previousScore)
                        : null
                    );

                  const ChangeIcon = getChangeIcon(change);

                  return (
                    <div
                      key={config.title}
                      className="rounded-xl border border-slate-200 bg-white/70 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-ink">
                            {config.title}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {config.description}
                          </p>
                        </div>

                        <div className={`flex items-center gap-1 text-sm font-extrabold ${getChangeColor(change)}`}>
                          {change !== null && change > 0 ? "+" : ""}
                          {formatNumber(change)}
                          <ChangeIcon size={17} />
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <div className="rounded-lg bg-slate-50 p-3">
                          <p className="text-[9px] font-semibold text-slate-400">
                            Previous
                          </p>
                          <p className="mt-1 text-sm font-extrabold text-ink">
                            {previousScore ?? "--"}
                            {previousScore !== null ? "/100" : ""}
                          </p>
                        </div>

                        <div className="rounded-lg bg-blue-50 p-3">
                          <p className="text-[9px] font-semibold text-blue-500">
                            Latest
                          </p>
                          <p className="mt-1 text-sm font-extrabold text-blue-700">
                            {currentScore ?? "--"}
                            {currentScore !== null ? "/100" : ""}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="mt-5 rounded-xl border border-amber-100 bg-amber-50 p-4">
              <p className="text-xs font-bold text-amber-800">
                Comparison not available
              </p>
              <p className="mt-1 text-[10px] leading-5 text-amber-700">
                {comparisonError ||
                  "Save at least two assessments to compare your financial health progress."}
              </p>
            </div>
          )}
        </section>

        {/* Assessment History */}
        <section className="glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <History size={19} className="text-accent" />

              <h2 className="font-['Manrope'] text-base font-extrabold text-ink">
                Assessment History
              </h2>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-bold text-blue-700">
              {history.length} Saved Assessments
            </span>
          </div>

          <p className="mt-2 text-[10px] text-slate-400">
            {demoMode
              ? "This section shows previously saved real assessments. Demo data is not included."
              : ""}
          </p>

          {history.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">
              No saved assessments yet. Save your first assessment to see history here.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/70 p-4"
                >
                  <div>
                    <p className="text-xs font-bold text-ink">
                      Assessment #{item.id}
                    </p>

                    <p className="mt-1 text-[10px] text-slate-400">
                      {item.created_at
                        ? new Date(item.created_at).toLocaleString()
                        : item.assessment_date}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-extrabold text-ink">
                        {item.score ?? "--"}/100
                      </p>

                      <p className="text-[10px] text-slate-500">
                        {item.rating}
                      </p>
                    </div>

                    <button
                      onClick={() => viewHistoryDetails(item.id)}
                      disabled={detailsLoading && selectedHistory === item.id}
                      className="flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-[10px] font-bold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      {detailsLoading && selectedHistory === item.id ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Eye size={13} />
                      )}
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Historical Assessment Details */}
        {selectedHistory !== null && (
          <section className="glass-card rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <FileText size={19} className="text-accent" />
                  <h2 className="font-['Manrope'] text-base font-extrabold text-ink">
                    Assessment #{selectedHistory} Details
                  </h2>
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  Complete information saved in this historical assessment.
                </p>
              </div>

              <button
                onClick={closeHistoryDetails}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                <X size={14} />
                Close
              </button>
            </div>

            {detailsLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500">
                <Loader2 size={17} className="animate-spin" />
                Loading saved assessment details...
              </div>
            ) : historyDetails ? (
              <>
                <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                  <div className="rounded-xl bg-blue-50 p-4">
                    <p className="text-[10px] font-semibold text-blue-600">
                      Overall Score
                    </p>
                    <p className="mt-2 text-2xl font-extrabold text-blue-700">
                      {detailAssessment.overall_score ??
                        detailAssessment.score ??
                        "--"}
                      <span className="text-xs text-blue-400">/100</span>
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-[10px] font-semibold text-slate-500">
                      Rating
                    </p>
                    <p className="mt-2 text-sm font-extrabold text-ink">
                      {detailAssessment.rating || "--"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-[10px] font-semibold text-slate-500">
                      Assessment Date
                    </p>
                    <p className="mt-2 text-sm font-extrabold text-ink">
                      {detailAssessment.assessment_date || "--"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-[10px] font-semibold text-slate-500">
                      Indicators Evaluated
                    </p>
                    <p className="mt-2 text-sm font-extrabold text-ink">
                      {detailAssessment.available_indicators ??
                        detailIndicators.filter(
                          (item) =>
                            item.score !== null &&
                            item.score !== undefined
                        ).length}
                      /6
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <h3 className="text-sm font-extrabold text-ink">
                    Historical Financial Indicators
                  </h3>

                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    {indicatorConfig.map((config) => {
                      const item = detailIndicators.find(
                        (indicator) => indicator.name === config.title
                      );

                      const Icon = config.icon;

                      return (
                        <div
                          key={config.title}
                          className="rounded-xl border border-slate-200 bg-white/70 p-4"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <Icon size={16} className="text-accent" />
                              <p className="text-xs font-bold text-ink">
                                {config.title}
                              </p>
                            </div>

                            <span className="text-sm font-extrabold text-ink">
                              {item?.score ?? "--"}
                              {item?.score !== null &&
                              item?.score !== undefined
                                ? "/100"
                                : ""}
                            </span>
                          </div>

                          <p className="mt-2 text-[10px] leading-5 text-slate-500">
                            {item?.explanation ||
                              "No explanation available for this indicator."}
                          </p>

                          {item?.status && (
                            <p className="mt-2 text-[9px] font-bold text-slate-400">
                              Status: {item.status}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {detailBreakdown && (
                  <div className="mt-5 rounded-xl border border-slate-200 bg-white/70 p-4">
                    <h3 className="text-sm font-extrabold text-ink">
                      Historical Score Breakdown
                    </h3>

                    <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
                      <div>
                        <p className="text-[9px] text-slate-400">
                          Original Weight
                        </p>
                        <p className="mt-1 text-sm font-extrabold text-ink">
                          {formatNumber(detailBreakdown.original_total_weight, 0)}%
                        </p>
                      </div>

                      <div>
                        <p className="text-[9px] text-slate-400">
                          Available Weight
                        </p>
                        <p className="mt-1 text-sm font-extrabold text-ink">
                          {formatNumber(detailBreakdown.available_weight, 0)}%
                        </p>
                      </div>

                      <div>
                        <p className="text-[9px] text-slate-400">
                          Missing Weight
                        </p>
                        <p className="mt-1 text-sm font-extrabold text-ink">
                          {formatNumber(detailBreakdown.missing_weight, 0)}%
                        </p>
                      </div>

                      <div>
                        <p className="text-[9px] text-slate-400">
                          Score
                        </p>
                        <p className="mt-1 text-sm font-extrabold text-accent">
                          {detailBreakdown.overall_score ?? "--"}/100
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle size={16} className="text-amber-600" />
                      <h3 className="text-xs font-extrabold text-amber-800">
                        Risks Identified
                      </h3>
                    </div>

                    <div className="mt-3 space-y-2">
                      {detailRisks.length > 0 ? (
                        detailRisks.map((risk, index) => (
                          <p
                            key={index}
                            className="text-[10px] leading-5 text-amber-800"
                          >
                            • {risk}
                          </p>
                        ))
                      ) : (
                        <p className="text-[10px] text-amber-700">
                          No risk information saved.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                    <div className="flex items-center gap-2">
                      <Lightbulb size={16} className="text-blue-600" />
                      <h3 className="text-xs font-extrabold text-blue-800">
                        Recommendations
                      </h3>
                    </div>

                    <div className="mt-3 space-y-2">
                      {detailRecommendations.length > 0 ? (
                        detailRecommendations.map((recommendation, index) => (
                          <p
                            key={index}
                            className="text-[10px] leading-5 text-blue-800"
                          >
                            • {recommendation}
                          </p>
                        ))
                      ) : (
                        <p className="text-[10px] text-blue-700">
                          No recommendations saved.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <p className="mt-5 text-xs text-slate-400">
                Historical assessment details could not be loaded.
              </p>
            )}
          </section>
        )}

        {/* Report */}
        <section className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8edf8] text-accent">
              <FileText size={19} />
            </div>

            <div>
              <h2 className="text-sm font-extrabold text-ink">
                Assessment Report
              </h2>

              <p className="mt-1 text-[10px] text-slate-400">
                {demoMode
                  ? "Load real data to download your saved assessment report."
                  : "Download your latest saved assessment report."}
              </p>
            </div>
          </div>

          <button
            onClick={fetchReport}
            disabled={demoMode}
            className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
          >
            <FileText size={15} />
            Download Report
          </button>
        </section>

        {/* Disclaimer */}
        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white/60 p-4">
          <ShieldCheck size={17} className="mt-0.5 shrink-0 text-slate-500" />

          <p className="text-[10px] leading-5 text-slate-500">
            {assessment?.disclaimer ||
              "CashGuard Financial Health Score is an internal business assessment indicator. It is not an official credit score, credit bureau rating or lending approval decision."}
          </p>
        </div>
      </div>
    </>
  );
}




