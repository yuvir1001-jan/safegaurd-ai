import { useEffect, useState } from "react";
import PageHeader from "../components/PageHeader";
import { Sparkles, AlertTriangle, Activity, ShieldCheck } from "lucide-react";
import { getFinancialInsights } from "../utils/api";

export default function Insights() {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchInsights() {
      try {
        const data = await getFinancialInsights(10000, 0);
        setInsights(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchInsights();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Insights"
        description="Understand your business cash flow, financial health and potential risks."
      />

      {loading && (
        <p className="text-sm text-slate-500">
          Analysing financial data...
        </p>
      )}

      {!loading && error && (
        <div className="glass-card rounded-2xl p-5 text-sm text-slate-500">
          Financial insights unavailable: {error}
        </div>
      )}

      {!loading && !error && insights && (
        <div className="grid gap-4 md:grid-cols-2">
          <section className="glass-card rounded-2xl p-5">
            <Activity className="mb-3 text-accent" />
            <h2 className="font-bold">Financial Trends</h2>
            <pre className="mt-3 whitespace-pre-wrap text-sm text-slate-600">
              {JSON.stringify(insights.trends, null, 2)}
            </pre>
          </section>

          <section className="glass-card rounded-2xl p-5">
            <ShieldCheck className="mb-3 text-accent" />
            <h2 className="font-bold">Cash Flow Health</h2>
            <pre className="mt-3 whitespace-pre-wrap text-sm text-slate-600">
              {JSON.stringify(insights.health, null, 2)}
            </pre>
          </section>

          <section className="glass-card rounded-2xl p-5 md:col-span-2">
            <AlertTriangle className="mb-3 text-accent" />
            <h2 className="font-bold">Financial Risks</h2>
            {insights.risks?.length ? (
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
                {insights.risks.map((risk, index) => (
                  <li key={index}>{risk}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-500">No risks reported.</p>
            )}
          </section>

          <section className="glass-card rounded-2xl p-5 md:col-span-2">
            <Sparkles className="mb-3 text-accent" />
            <h2 className="font-bold">AI-Generated Insights</h2>
            {insights.insights?.length ? (
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
                {insights.insights.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                No insights available yet.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}