"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check2, CreditCard, HelpCircle, Lock, Settings2, X } from "lucide-react";

type PaymentGateway = "STRIPE" | "FLUTTERWAVE" | "MANUAL";
export default function StoreSettingsPage() {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedGateway, setSelectedGateway] = useState<PaymentGateway | null>(null);

type SettingsData = {
  storeName: string;
  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      const response = await fetch("/api/settings", { cache: "no-store" });
      if (!response.ok) throw new Error("Failed to load settings.");
      const data = await response.json();
      setSettings(data);
      setSelectedGateway(data.defaultGateway ?? null);
    } catch {
      setError("Unable to load store settings.");
    } finally {
      setLoading(false);
  async function updateFlutterwaveKey(value: string) {
    if (!settings) return;
    setError("");
    try {
      const response = await fetch("/api/settings/flutterwave", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicKey: value.trim() }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Failed to update Flutterwave key.");
      }
      setNotice("Flutterwave public key saved.");
  const gatewayOptions = [
    {
      value: "STRIPE" as PaymentGateway,
      label: "Stripe",
      description: "Accept credit cards, Apple Pay, Google Pay, and more.",
      icon: CreditCard,
      connected: settings?.stripeConnected ?? false,
    },
    {
  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-5 py-7 sm:px-8 sm:py-9">
        <div className="flex justify-center py-16">
          <div className="flex flex-col items-center gap-2">
            <Settings2 className="animate-spin text-emerald-700" size={24} />
            <p className="text-sm text-slate-600">Loading settings…</p>
          </div>
        </div>
      </main>
    );
  }


  return (
    <main className="mx-auto max-w-5xl px-5 py-7 sm:px-8 sm:py-9">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="eyebrow">Store management</p>

      {notice && (
        <div className="mt-6 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {notice}
          <button type="button" aria-label="Dismiss notice" onClick={() => setNotice("")} className="ml-3 inline text-emerald-700 hover:text-emerald-950"><X size={14} /></button>
        </div>
      )}
      {error && <p className="mt-6 form-error" role="alert">{error}</p>}

      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-7">
          <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-slate-500 mb-6">Store identity</h2>
          <div className="space-y-4">
            <div><p className="text-xs font-semibold text-slate-700">Store name</p><p className="text-sm text-slate-900">{settings.storeName}</p></div>
            <div><p className="text-xs font-semibold text-slate-700">Subdomain</p><p className="text-sm text-slate-900">{settings.subdomain}.localhost:3000</p></div>
            <div><p className="text-xs font-semibold text-slate-700">Currency</p><p className="text-sm text-slate-900">{settings.currency}</p></div>
          </div>
        </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Store Settings</h1>
          <p className="mt-2 text-sm text-slate-600">Configure your store identity, currency, and payment gateways.</p>
        </div>
        <Link href="/dashboard" className="mt-6 lg:mt-0 inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:text-emerald-950">
          Back to overview <ArrowRight size={15} />
        </Link>
      </div>
  if (!settings) {
    return (
      <main className="mx-auto max-w-5xl px-5 py-7 sm:px-8 sm:py-9">
        <p className="form-error mt-4" role="alert">{error}</p>
        <Link href="/dashboard" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:text-emerald-950">
          Back to overview <ArrowRight size={15} />
        </Link>
      </main>
    );
  }

  const urlParams = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  const stripeConnectedParam = urlParams.get("stripeConnected");
  const stripeErrorParam = urlParams.get("stripeError");

  useEffect(() => {
    if (stripeConnectedParam === "true") {
      setNotice("Stripe account connected successfully.");
      loadSettings();
    } else if (stripeErrorParam) {
      setError(`Stripe connection failed: ${stripeErrorParam}`);
    }
    if (stripeConnectedParam || stripeErrorParam) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [stripeConnectedParam, stripeErrorParam]);
      value: "FLUTTERWAVE" as PaymentGateway,
      label: "Flutterwave",
      description: "Accept payments across Africa with mobile money, bank transfers, and cards.",
      icon: Lock,
      connected: !!settings?.flutterwavePublicKey,
    },
    {
      value: "MANUAL" as PaymentGateway,
      label: "Manual / Bank Transfer",
      description: "Customers pay via bank transfer or cash on delivery.",
      icon: HelpCircle,
      connected: true,
    },
  ];

  const activeGateway = gatewayOptions.find((g) => g.value === selectedGateway);
      loadSettings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update Flutterwave key.");
    }
  }

  async function setDefaultGateway(gateway: PaymentGateway) {
    if (!settings) return;
    setError("");
    try {
      const response = await fetch("/api/settings/gateway", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gateway }),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Failed to set default gateway.");
      }
      setNotice(`Default payment gateway set to ${gateway}.`);
      loadSettings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to set default gateway.");
    }
  }

  function handleStripeConnect() {
    if (!settings) return;
    if (settings.stripeConnected) return;
    window.location.href = "/api/stripe/connect";
  }
    }
  }
  subdomain: string;
  currency: string;
  stripeConnected: boolean;
  stripeAccountId: string | null;
  flutterwavePublicKey: string | null;
  defaultGateway: PaymentGateway | null;
};
