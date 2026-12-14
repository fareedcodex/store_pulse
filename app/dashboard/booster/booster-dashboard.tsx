"use client";

import { Activity, Gauge, LoaderCircle, RefreshCw, Zap } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

type MetricName = "TTFB" | "FCP" | "LCP" | "INP" | "CLS";
type RouteGroup = "storefront" | "dashboard" | "marketing" | "other";

type MetricRow = {
  metric: MetricName;
  route: RouteGroup;
  p75: number | string;
  samples: number | string;
};

const METRIC_TARGETS: Record<MetricName, { value: number; unit: string }> = {
  TTFB: { value: 800, unit: "ms" },
  FCP: { value: 1800, unit: "ms" },
  LCP: { value: 2500, unit: "ms" },
  INP: { value: 200, unit: "ms" },
  CLS: { value: 0.1, unit: "" },
};

const METRIC_LABELS: Record<MetricName, string> = {
  TTFB: "Time to first byte",
  FCP: "First contentful paint",
  LCP: "Largest contentful paint",
  INP: "Interaction to next paint",
  CLS: "Cumulative layout shift",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMetricRow(value: unknown): value is MetricRow {
  return (
    isRecord(value) &&
    ["TTFB", "FCP", "LCP", "INP", "CLS"].includes(String(value.metric)) &&
    ["storefront", "dashboard", "marketing", "other"].includes(String(value.route)) &&
    (typeof value.p75 === "number" || typeof value.p75 === "string") &&
    (typeof value.samples === "number" || typeof value.samples === "string")
  );
}

export default function BoosterDashboard() {
  const [rows, setRows] = useState<MetricRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/booster/metrics", { cache: "no-store" });
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          isRecord(result) && typeof result.error === "string"
            ? result.error
            : "Unable to load performance metrics.",
        );
      }
      if (!isRecord(result) || !Array.isArray(result.metrics) || !result.metrics.every(isMetricRow)) {
        throw new Error("Performance metrics response had an invalid format.");
      }
      setRows(result.metrics);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load performance metrics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  const metrics = useMemo(() => {
    return rows.flatMap((row) => {
      const p75 = Number(row.p75);
      const samples = Number(row.samples);
      if (!Number.isFinite(p75) || !Number.isFinite(samples) || samples <= 0) return [];
      return [{ metric: row.metric, route: row.route, p75, samples }];
    });
  }, [rows]);

  return (
    <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8 sm:py-9">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Store performance</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Booster</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Real-user Core Web Vitals for this store over the last 7 days. Storefront data remains live;
            performance telemetry is sampled to limit overhead.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadMetrics()}
          disabled={loading}
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          {loading ? <LoaderCircle size={15} className="animate-spin" /> : <RefreshCw size={15} />}
          Refresh
        </button>
      </div>

      <section className="mt-7 grid gap-4 sm:grid-cols-3">
        <SummaryCard icon={Activity} label="Metrics tracked" value={metrics.length} />
        <SummaryCard
          icon={Gauge}
          label="Route groups"
          value={new Set(metrics.map((metric) => metric.route)).size}
        />
        <SummaryCard
          icon={Zap}
          label="Estimated metric reports"
          value={metrics.reduce((total, metric) => total + metric.samples, 0).toLocaleString()}
        />
      </section>

      {error && <p className="form-error mt-6" role="alert">{error}</p>}

      <section className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <h2 className="text-sm font-semibold text-slate-950">Field performance</h2>
          <p className="mt-1 text-xs text-slate-500">
            Estimated 75th-percentile values compared with Core Web Vitals targets.
          </p>
        </div>
        {loading ? (
          <div className="flex justify-center py-16">
            <LoaderCircle className="animate-spin text-emerald-700" />
          </div>
        ) : metrics.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  <th className="px-5 py-3">Metric</th>
                  <th className="px-4 py-3">Area</th>
                  <th className="px-4 py-3">75th percentile</th>
                  <th className="px-5 py-3 text-right">Estimated samples</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.map((metric) => {
                  const target = METRIC_TARGETS[metric.metric];
                  const good = metric.p75 <= target.value;
                  return (
                    <tr key={`${metric.metric}:${metric.route}`} className="text-sm">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{metric.metric}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{METRIC_LABELS[metric.metric]}</p>
                      </td>
                      <td className="px-4 py-4 capitalize text-slate-700">{metric.route}</td>
                      <td className="px-4 py-4">
                        <span className={`font-semibold ${good ? "text-emerald-800" : "text-amber-800"}`}>
                          {metric.metric === "CLS" ? metric.p75.toFixed(3) : `${Math.round(metric.p75)} ${target.unit}`}
                        </span>
                        <span className="ml-2 text-xs text-slate-500">
                          {good ? "At target" : "Above target"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right text-slate-600">{Math.round(metric.samples).toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <Gauge className="mx-auto text-emerald-700" size={26} />
            <h3 className="mt-4 text-sm font-semibold text-slate-900">No field data yet</h3>
            <p className="mx-auto mt-2 max-w-lg text-xs leading-5 text-slate-500">
              Visit your storefront and dashboard after deploying with Analytics Engine enabled.
              Reports are sampled at 10%; new data can take a short time to appear.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Activity;
  label: string;
  value: string | number;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">{value}</p>
        </div>
        <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-800">
          <Icon size={18} />
        </span>
      </div>
    </article>
  );
}
