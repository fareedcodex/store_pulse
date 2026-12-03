"use client";

import {
  Check,
  LoaderCircle,
  RefreshCw,
  Undo2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type ReturnRequest = {
  id: string;
  customerEmail: string;
  reason: string;
  resolutionType: "EXCHANGE" | "STORE_CREDIT" | "REFUND";
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  order: { orderNumber: string };
};

export default function ReturnsManagerPage() {
  const [requests, setRequests] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRequests = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/returns", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to load return requests.");
      setRequests(result.requests);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load return requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  async function decide(
    request: ReturnRequest,
    status: "APPROVED" | "REJECTED",
  ) {
    setBusyId(request.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/returns", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: request.id, status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to update return request.");
      setNotice(
        status === "APPROVED"
          ? `Return for order #${request.order.orderNumber} approved.`
          : `Return for order #${request.order.orderNumber} rejected.`,
      );
      await loadRequests();
    } catch (decisionError) {
      setError(
        decisionError instanceof Error
          ? decisionError.message
          : "Unable to update return request.",
      );
    } finally {
      setBusyId(null);
    }
  }

  const pendingCount = requests.filter((request) => request.status === "PENDING").length;

  return (
    <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8 sm:py-9">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Built-in customer care</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
            Returns &amp; Exchanges
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Review customer requests and record a clear decision.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadRequests()}
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Metric label="All requests" value={requests.length} />
        <Metric label="Awaiting review" value={pendingCount} attention={pendingCount > 0} />
        <Metric label="Resolved" value={requests.length - pendingCount} />
      </div>

      {error && <p className="form-error mt-5" role="alert">{error}</p>}
      {notice && (
        <div className="mt-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {notice}
          <button type="button" aria-label="Dismiss notice" onClick={() => setNotice("")}><X size={15} /></button>
        </div>
      )}

      <section className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-950">Customer requests</h2>
            <p className="mt-1 text-xs text-slate-500">Latest 200 requests for your store.</p>
          </div>
          <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-800"><Undo2 size={18} /></span>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><LoaderCircle className="animate-spin text-emerald-700" /></div>
        ) : requests.length ? (
          <div className="divide-y divide-slate-100">
            {requests.map((request) => (
              <article key={request.id} className="px-5 py-5 sm:px-6">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <h3 className="text-sm font-semibold text-slate-950">
                        Order #{request.order.orderNumber}
                      </h3>
                      <Status status={request.status} />
                      <span className="text-[11px] text-slate-400">
                        {new Intl.DateTimeFormat("en", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(request.createdAt))}
                      </span>
                    </div>
                    <p className="mt-2 break-all text-xs font-medium text-slate-700">{request.customerEmail}</p>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{request.reason}</p>
                    <p className="mt-3 text-xs text-slate-500">
                      Requested resolution:{" "}
                      <span className="font-semibold text-slate-800">
                        {request.resolutionType === "EXCHANGE"
                          ? "Exchange"
                          : request.resolutionType === "REFUND"
                            ? "Refund"
                            : "Store credit"}
                      </span>
                    </p>
                  </div>

                  {request.status === "PENDING" && (
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => void decide(request, "APPROVED")}
                        disabled={busyId !== null}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                      >
                        {busyId === request.id ? <LoaderCircle className="animate-spin" size={14} /> : <Check size={14} />}
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void decide(request, "REJECTED")}
                        disabled={busyId !== null}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                      >
                        <X size={14} /> Reject
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-slate-50 text-slate-500"><Undo2 size={20} /></span>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">No return requests yet</h3>
            <p className="mt-1 text-xs text-slate-500">New customer requests will appear here for review.</p>
          </div>
        )}
      </section>
    </main>
  );
}

function Metric({
  label,
  value,
  attention = false,
}: {
  label: string;
  value: number;
  attention?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-2 text-2xl font-semibold tracking-tight ${attention ? "text-amber-700" : "text-slate-950"}`}>{value}</p>
    </div>
  );
}

function Status({ status }: { status: ReturnRequest["status"] }) {
  const color =
    status === "APPROVED"
      ? "bg-emerald-50 text-emerald-800"
      : status === "REJECTED"
        ? "bg-rose-50 text-rose-800"
        : "bg-amber-50 text-amber-800";
  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${color}`}>
      {status.toLowerCase()}
    </span>
  );
}
