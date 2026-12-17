"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  CreditCard,
  HelpCircle,
  Lock,
  Settings2,
  X,
} from "lucide-react";

type PaymentGateway = "STRIPE" | "FLUTTERWAVE" | "MANUAL";

type SettingsData = {
  storeName: string;
  subdomain: string;
  currency: string;
  stripeConnected: boolean;
  stripeAccountId: string | null;
  flutterwavePublicKey: string | null;
  defaultGateway: PaymentGateway | null;
};

export default function StoreSettingsPage() {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedGateway, setSelectedGateway] = useState<PaymentGateway | null>(
    null
  );
  const [flutterwaveKey, setFlutterwaveKey] = useState("");

  async function loadSettings() {
    try {
      const response = await fetch("/api/settings", { cache: "no-store" });
      if (!response.ok) throw new Error("Failed to load settings.");
      const data: SettingsData = await response.json();
      setSettings(data);
      setSelectedGateway((prev) => prev ?? data.defaultGateway ?? "STRIPE");
      setFlutterwaveKey(data.flutterwavePublicKey ?? "");
    } catch {
      setError("Unable to load store settings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const urlParams = new URLSearchParams(window.location.search);
    const stripeConnectedParam = urlParams.get("stripeConnected");
    const stripeErrorParam = urlParams.get("stripeError");

    if (stripeConnectedParam === "true") {
      setNotice("Stripe account connected successfully.");
      loadSettings();
    } else if (stripeErrorParam) {
      setError(`Stripe connection failed: ${stripeErrorParam}`);
    }

    if (stripeConnectedParam || stripeErrorParam) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  async function updateFlutterwaveKey(value: string) {
    if (!settings || saving) return;
    setError("");
    setSaving(true);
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
      await loadSettings();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update Flutterwave key."
      );
    } finally {
      setSaving(false);
    }
  }

  async function setDefaultGateway(gateway: PaymentGateway) {
    if (!settings || saving) return;
    setError("");
    setSaving(true);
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
      await loadSettings();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to set default gateway."
      );
    } finally {
      setSaving(false);
    }
  }

  function handleStripeConnect() {
    if (!settings || settings.stripeConnected) return;
    window.location.href = "/api/stripe/connect";
  }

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

  if (!settings) {
    return (
      <main className="mx-auto max-w-5xl px-5 py-7 sm:px-8 sm:py-9">
        <p className="form-error mt-4" role="alert">
          {error || "Unable to load store settings."}
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:text-emerald-950"
        >
          Back to overview <ArrowRight size={15} />
        </Link>
      </main>
    );
  }

  const gatewayOptions = [
    {
      value: "STRIPE" as PaymentGateway,
      label: "Stripe",
      description: "Accept credit cards, Apple Pay, Google Pay, and more.",
      icon: CreditCard,
      connected: settings.stripeConnected,
    },
    {
      value: "FLUTTERWAVE" as PaymentGateway,
      label: "Flutterwave",
      description:
        "Accept payments across Africa with mobile money, bank transfers, and cards.",
      icon: Lock,
      connected: !!settings.flutterwavePublicKey,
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

  return (
    <main className="mx-auto max-w-5xl px-5 py-7 sm:px-8 sm:py-9">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="eyebrow">Store management</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
            Store Settings
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Configure your store identity, currency, and payment gateways.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:text-emerald-950 lg:mt-0"
        >
          Back to overview <ArrowRight size={15} />
        </Link>
      </div>

      {notice && (
        <div className="mt-6 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span>{notice}</span>
          <button
            type="button"
            aria-label="Dismiss notice"
            onClick={() => setNotice("")}
            className="ml-3 text-emerald-700 hover:text-emerald-950"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {error && (
        <p className="form-error mt-6" role="alert">
          {error}
        </p>
      )}

      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 lg:col-span-4">
          <h2 className="mb-6 text-sm font-semibold uppercase tracking-[0.15em] text-slate-500">
            Store identity
          </h2>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-slate-700">Store name</p>
              <p className="text-sm text-slate-900">{settings.storeName}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-700">Subdomain</p>
              <p className="text-sm text-slate-900">{settings.subdomain}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-700">Currency</p>
              <p className="text-sm text-slate-900">{settings.currency}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-7 lg:col-span-8">
          <h2 className="mb-6 text-sm font-semibold uppercase tracking-[0.15em] text-slate-500">
            Payment gateways
          </h2>

          <div className="space-y-3">
            {gatewayOptions.map((option) => {
              const Icon = option.icon;
              const isSelected = selectedGateway === option.value;
              const isDefault = settings.defaultGateway === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setSelectedGateway(option.value)}
                  className={`flex w-full items-start justify-between rounded-xl border p-4 text-left transition ${
                    isSelected
                      ? "border-emerald-700 bg-emerald-50/40"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Icon className="mt-0.5 text-emerald-700" size={18} />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {option.label}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        {option.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isDefault && (
                      <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-medium text-white">
                        Default
                      </span>
                    )}
                    {option.connected && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                        <Check size={12} /> Connected
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {activeGateway && (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-5">
              {activeGateway.value === "STRIPE" && (
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <p className="text-sm text-slate-700">
                    {settings.stripeConnected
                      ? `Connected account: ${settings.stripeAccountId}`
                      : "Connect your Stripe account to accept card payments."}
                  </p>
                  {!settings.stripeConnected ? (
                    <button
                      type="button"
                      onClick={handleStripeConnect}
                      className="button-primary"
                    >
                      Connect Stripe
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={saving || settings.defaultGateway === "STRIPE"}
                      onClick={() => setDefaultGateway("STRIPE")}
                      className="button-primary disabled:opacity-50"
                    >
                      {settings.defaultGateway === "STRIPE"
                        ? "Default Gateway"
                        : "Set as Default"}
                    </button>
                  )}
                </div>
              )}

              {activeGateway.value === "FLUTTERWAVE" && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="flutterwave-key"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Flutterwave Public Key
                    </label>
                    <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                      <input
                        id="flutterwave-key"
                        type="text"
                        value={flutterwaveKey}
                        onChange={(e) => setFlutterwaveKey(e.target.value)}
                        placeholder="FLWPUBK_TEST-..."
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={saving || !flutterwaveKey.trim()}
                        onClick={() => updateFlutterwaveKey(flutterwaveKey)}
                        className="button-primary disabled:opacity-50"
                      >
                        {saving ? "Saving..." : "Save Key"}
                      </button>
                    </div>
                  </div>

                  {settings.flutterwavePublicKey && (
                    <div className="flex justify-end border-t border-slate-200 pt-4">
                      <button
                        type="button"
                        disabled={
                          saving || settings.defaultGateway === "FLUTTERWAVE"
                        }
                        onClick={() => setDefaultGateway("FLUTTERWAVE")}
                        className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {settings.defaultGateway === "FLUTTERWAVE"
                          ? "Default Gateway"
                          : "Set as Default"}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {activeGateway.value === "MANUAL" && (
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <p className="text-sm text-slate-700">
                    Allow customers to place orders using bank transfer or cash
                    on delivery.
                  </p>
                  <button
                    type="button"
                    disabled={saving || settings.defaultGateway === "MANUAL"}
                    onClick={() => setDefaultGateway("MANUAL")}
                    className="button-primary disabled:opacity-50"
                  >
                    {settings.defaultGateway === "MANUAL"
                      ? "Default Gateway"
                      : "Set as Default"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
