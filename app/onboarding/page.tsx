"use client";

import Link from "next/link";
import { ArrowRight, Check, LoaderCircle, ShoppingBag, Sparkles } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { slugify } from "@/lib/store-validation";

type Availability =
  | "idle"
  | "checking"
  | "available"
  | "taken"
  | "invalid"
  | "unavailable";

export default function OnboardingPage() {
  const [storeName, setStoreName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [customSubdomain, setCustomSubdomain] = useState(false);
  const [currency, setCurrency] = useState<"NGN" | "USD">("NGN");
  const [businessPrompt, setBusinessPrompt] = useState("");
  const [availability, setAvailability] = useState<Availability>("idle");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void fetch("/api/auth/me")
      .then((response) => {
        if (response.status === 401) {
          window.location.replace("/sign-in");
          return null;
        }
        if (!response.ok) throw new Error("Unable to verify your account.");
        return response.json();
      })
      .then((result) => {
        if (!active) return;
        if (result) {
          const prompt = new URLSearchParams(window.location.search).get("businessPrompt");
          if (prompt) setBusinessPrompt(prompt.slice(0, 2000));
          setAuthLoading(false);
        }
      })
      .catch((authError: unknown) => {
        if (!active) return;
        setError(authError instanceof Error ? authError.message : "Unable to verify your account.");
        setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!subdomain) {
      setAvailability("idle");
      return;
    }
    let active = true;
    setAvailability("checking");
    const timer = window.setTimeout(() => {
      void fetch(`/api/stores/availability?subdomain=${encodeURIComponent(subdomain)}`)
        .then(async (response) => {
          const result = await response.json();
          if (!response.ok) throw new Error(result.error ?? "Availability check failed.");
          if (active) setAvailability(result.available ? "available" : "taken");
        })
        .catch(() => {
          if (active) setAvailability("unavailable");
        });
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [subdomain]);

  const storeUrl = useMemo(
    () => (subdomain ? `${subdomain}.localhost:3000` : "your-store.localhost:3000"),
    [subdomain],
  );

  function updateStoreName(value: string) {
    setStoreName(value);
    if (!customSubdomain) setSubdomain(slugify(value));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/stores/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessPrompt, storeName, subdomain, currency }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to generate your store.");
      window.location.assign(result.redirectTo ?? "/dashboard");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to generate your store.",
      );
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8faf9] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="flex w-fit items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-emerald-700 text-white">
            <ShoppingBag size={18} />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-950">
            store<span className="text-emerald-700">pulse</span>
          </span>
        </Link>

        <div className="mt-9 flex items-start justify-between gap-5">
          <div>
            <p className="eyebrow">Your store starts here · Step 1 of 1</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Let&apos;s bring your idea to life.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
              Tell us what you&apos;re building. We&apos;ll shape a storefront and a thoughtful first collection around it.
            </p>
          </div>
          <span className="hidden size-12 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-emerald-800 sm:grid">
            <Sparkles size={22} />
          </span>
        </div>

        <form onSubmit={submit} className="mt-8 space-y-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <label className="form-label">
            Store name
            <input
              className="form-input"
              value={storeName}
              onChange={(event) => updateStoreName(event.target.value)}
              placeholder="e.g. Northline Goods"
              minLength={2}
              maxLength={80}
              required
              disabled={authLoading || loading}
            />
          </label>

          <div className="form-label">
            Your store address
            <div className="flex overflow-hidden rounded-xl border border-slate-300 bg-white transition focus-within:border-emerald-700 focus-within:ring-2 focus-within:ring-emerald-100">
              <input
                className="min-w-0 flex-1 border-0 bg-transparent px-3.5 py-3 text-sm text-slate-900 outline-none focus:ring-0"
                value={subdomain}
                onChange={(event) => {
                  setCustomSubdomain(true);
                  setSubdomain(slugify(event.target.value));
                }}
                placeholder="your-store"
                minLength={3}
                maxLength={40}
                required
                disabled={authLoading || loading}
                aria-describedby="store-address-status"
              />
              <span className="flex items-center border-l border-slate-200 bg-slate-50 px-3 text-xs text-slate-500 sm:text-sm">
                .localhost:3000
              </span>
            </div>
            <span id="store-address-status" className="mt-1 flex min-h-5 items-center gap-1.5 text-xs font-medium">
              {availability === "checking" && <><LoaderCircle size={13} className="animate-spin text-slate-400" /> Checking address…</>}
              {availability === "available" && <><Check size={13} className="text-emerald-700" /> {storeUrl} is available</>}
              {availability === "taken" && <span className="text-rose-700">That address is already taken.</span>}
              {availability === "invalid" && <span className="text-rose-700">Use 3–40 letters, numbers, or hyphens.</span>}
              {availability === "unavailable" && (
                <span className="text-rose-700">
                  We couldn&apos;t check the address. Make sure the database is configured, then refresh.
                </span>
              )}
              {availability === "idle" && <span className="text-slate-500">Your store will be available at {storeUrl}</span>}
            </span>
          </div>

          <label className="form-label">
            Store currency
            <select
              className="form-input"
              value={currency}
              onChange={(event) => setCurrency(event.target.value as "NGN" | "USD")}
              disabled={authLoading || loading}
            >
              <option value="NGN">NGN — Nigerian Naira</option>
              <option value="USD">USD — US Dollar</option>
            </select>
          </label>

          <label className="form-label">
            What will you sell?
            <textarea
              className="form-input min-h-32 resize-y"
              value={businessPrompt}
              onChange={(event) => setBusinessPrompt(event.target.value)}
              placeholder="Describe your products, who they are for, and what makes your brand special..."
              minLength={20}
              maxLength={2000}
              required
              disabled={authLoading || loading}
            />
            <span className="mt-1 text-xs font-normal text-slate-500">
              A couple of sentences help us create more relevant products. ({businessPrompt.length}/2000)
            </span>
          </label>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-slate-500">
              You can edit every detail after your store is generated.
            </p>
            <button
              type="submit"
              className="button-primary min-w-48"
              disabled={
                authLoading ||
                loading ||
                availability !== "available" ||
                businessPrompt.trim().length < 20
              }
            >
              {loading ? (
                <><LoaderCircle size={16} className="animate-spin" /> Building your store…</>
              ) : (
                <>Generate my store <ArrowRight size={16} /></>
              )}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
