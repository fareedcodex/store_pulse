"use client";

import { LoaderCircle, Send, CheckCircle2 } from "lucide-react";
import { useState, type FormEvent } from "react";

export function ReturnsForm({ subdomain }: { subdomain: string }) {
  const [orderNumber, setOrderNumber] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [reason, setReason] = useState("");
  const [resolutionType, setResolutionType] = useState("EXCHANGE");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch(
        `/api/storefront/${encodeURIComponent(subdomain)}/returns`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderNumber,
            customerEmail,
            reason,
            resolutionType,
          }),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "We couldn’t submit your request.");
      }
      setSuccess(true);
      setOrderNumber("");
      setCustomerEmail("");
      setReason("");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We couldn’t submit your request. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="py-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-700">
          <CheckCircle2 size={27} />
        </span>
        <h2 className="mt-5 text-lg font-semibold text-slate-950">
          Request received
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600">
          Your request has been sent to the store. Their team will review it and
          follow up using your order email.
        </p>
        <button
          type="button"
          onClick={() => setSuccess(false)}
          className="mt-6 text-sm font-semibold"
          style={{ color: "var(--store-primary)" }}
        >
          Submit another request
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <label className="form-label">
        Order number
        <input
          required
          autoComplete="off"
          maxLength={100}
          value={orderNumber}
          onChange={(event) => setOrderNumber(event.target.value)}
          placeholder="e.g. SP-1042"
          className="form-input"
        />
      </label>
      <label className="form-label">
        Email used at checkout
        <input
          required
          type="email"
          autoComplete="email"
          maxLength={254}
          value={customerEmail}
          onChange={(event) => setCustomerEmail(event.target.value)}
          placeholder="you@example.com"
          className="form-input"
        />
      </label>
      <label className="form-label">
        What would you like us to do?
        <select
          value={resolutionType}
          onChange={(event) => setResolutionType(event.target.value)}
          className="form-input"
        >
          <option value="EXCHANGE">Exchange</option>
          <option value="REFUND">Refund</option>
          <option value="STORE_CREDIT">Store credit</option>
        </select>
      </label>
      <label className="form-label">
        Tell us a little more
        <textarea
          required
          minLength={5}
          maxLength={2000}
          rows={4}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Share the reason for your request..."
          className="form-input resize-y"
        />
        <span className="-mt-1 text-right text-[11px] font-normal text-slate-400">
          {reason.length}/2,000
        </span>
      </label>
      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-wait disabled:opacity-70"
        style={{ backgroundColor: "var(--store-primary)" }}
      >
        {submitting ? (
          <>
            <LoaderCircle size={16} className="animate-spin" /> Sending request
          </>
        ) : (
          <>
            Submit return request <Send size={15} />
          </>
        )}
      </button>
    </form>
  );
}
