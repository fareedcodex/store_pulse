"use client";

import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleCheck,
  Layers3,
  Menu,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Zap,
} from "lucide-react";
import { FormEvent, useState } from "react";

const comparisons = [
  {
    feature: "Bundle inventory sync",
    detail: "Component stock stays in sync automatically",
    storepulse: "Built in",
    shopify: "Paid app required",
    icon: PackageCheck,
  },
  {
    feature: "AI product SEO",
    detail: "Generate titles and descriptions as you work",
    storepulse: "Built in",
    shopify: "Paid app required",
    icon: Sparkles,
  },
  {
    feature: "Mobile sticky cart",
    detail: "A faster path from product page to checkout",
    storepulse: "Built in",
    shopify: "Paid app required",
    icon: ShoppingBag,
  },
  {
    feature: "Stripe + Flutterwave",
    detail: "Flexible payments for global and African brands",
    storepulse: "Ready to connect",
    shopify: "Varies by region",
    icon: ShieldCheck,
  },
];

const features = [
  {
    icon: Layers3,
    title: "One clear workspace",
    description:
      "Products, orders, bundles, and returns belong together. No app maze to manage.",
  },
  {
    icon: Sparkles,
    title: "AI that does the busywork",
    description:
      "Turn a product idea into polished storefront copy, without starting from a blank page.",
  },
  {
    icon: Zap,
    title: "Fast by default",
    description:
      "A lean storefront and focused tools help keep every click feeling instant.",
  },
];

export default function HomePage() {
  const [idea, setIdea] = useState("");
  const [error, setError] = useState("");

  function generateStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedIdea = idea.trim();
    if (!trimmedIdea) {
      setError("Tell us a little about the store you want to build.");
      return;
    }

    setError("");
    window.location.assign(`/sign-up?businessPrompt=${encodeURIComponent(trimmedIdea)}`);
  }

  return (
    <main id="top" className="min-h-screen overflow-hidden bg-white text-slate-950">
      <div className="bg-emerald-950 px-4 py-2.5 text-center text-xs font-medium tracking-wide text-emerald-50 sm:text-sm">
        A better home for ambitious independent brands
        <span className="mx-2 text-emerald-400">·</span>
        Built for what you sell next
      </div>

      <header className="relative z-10 border-b border-slate-100 bg-white/90 backdrop-blur">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8"
        >
          <Link href="/" className="flex items-center gap-2.5" aria-label="StorePulse home">
            <span className="grid size-9 place-items-center rounded-xl bg-emerald-700 text-white shadow-sm shadow-emerald-900/15">
              <ShoppingBag size={19} strokeWidth={2.2} />
            </span>
            <span className="text-[19px] font-bold tracking-[-0.06em] text-slate-950">
              store<span className="text-emerald-700">pulse</span>
            </span>
          </Link>

          <div className="hidden items-center gap-9 md:flex">
            <a className="nav-link" href="#features">Features</a>
            <a className="nav-link" href="#pricing">Pricing</a>
            <Link className="nav-link" href="/sign-in">Login</Link>
            <Link className="button-primary !min-h-11 !px-5" href="/sign-up">
              Launch Store Free <ArrowRight size={16} />
            </Link>
          </div>

          <details className="group relative md:hidden">
            <summary
              aria-label="Open navigation menu"
              className="grid size-10 cursor-pointer list-none place-items-center rounded-xl border border-slate-200 text-slate-700"
            >
              <Menu size={19} />
            </summary>
            <div className="absolute right-0 top-12 grid w-52 gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              <a className="mobile-nav-link" href="#features">Features</a>
              <a className="mobile-nav-link" href="#pricing">Pricing</a>
              <Link className="mobile-nav-link" href="/sign-in">Login</Link>
              <Link className="button-primary mt-1" href="/sign-up">
                Launch Store Free <ArrowRight size={16} />
              </Link>
            </div>
          </details>
        </nav>
      </header>

      <section className="hero-grid relative isolate px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:pb-24 lg:pt-28">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[680px] bg-[radial-gradient(ellipse_at_50%_0%,rgba(16,185,129,0.10),transparent_62%)]" />
        <div className="mx-auto max-w-5xl text-center">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 shadow-sm">
            <Sparkles size={14} />
            Commerce, with a little more pulse
          </div>

          <h1 className="mx-auto max-w-4xl text-balance text-[clamp(2.75rem,7.2vw,5.75rem)] font-semibold leading-[0.99] tracking-[-0.075em] text-slate-950">
            Build &amp; Scale Your Online Store in{" "}
            <span className="text-emerald-700">30 Seconds</span>
            <span className="block">— Zero App Bloat.</span>
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-pretty text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
            Everything you need to sell more, working together from day one.
            No app pileup. No slowing down. Just room to grow.
          </p>

          <div className="mx-auto mt-9 max-w-3xl">
            <form
              onSubmit={generateStore}
              className="flex flex-col gap-2 rounded-[22px] border border-slate-200 bg-white p-2 shadow-[0_20px_70px_-35px_rgba(15,23,42,0.34)] sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Sparkles size={18} />
                </span>
                <label className="min-w-0 flex-1 text-left">
                  <span className="sr-only">Describe your business idea</span>
                  <input
                    value={idea}
                    onChange={(event) => {
                      setIdea(event.target.value);
                      if (error) setError("");
                    }}
                    className="w-full border-0 bg-transparent text-sm font-medium text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 focus:ring-0 sm:text-base"
                    placeholder="Describe your store idea..."
                    maxLength={140}
                  />
                </label>
              </div>
              <button className="button-primary min-h-[52px] shrink-0" type="submit">
                Generate Store <ArrowRight size={17} />
              </button>
            </form>

            {error ? (
              <p className="mt-3 text-left text-sm font-medium text-rose-700" role="alert">
                {error}
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-500 sm:text-sm">
                <span>Try</span>
                {["Streetwear brand in Lagos", "Clean skincare", "Specialty coffee"].map(
                  (sample, index) => (
                    <span key={sample} className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIdea(sample)}
                        className="font-medium text-slate-700 underline decoration-slate-300 underline-offset-4 transition hover:text-emerald-800"
                      >
                        {sample}
                      </button>
                      {index < 2 && <span className="text-slate-300">·</span>}
                    </span>
                  ),
                )}
              </div>
            )}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <Check size={15} className="text-emerald-700" /> Start for free
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check size={15} className="text-emerald-700" /> No credit card needed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check size={15} className="text-emerald-700" /> Your store, your brand
            </span>
          </div>
        </div>

        <div className="mx-auto mt-16 max-w-5xl sm:mt-20">
          <div className="overflow-hidden rounded-[26px] border border-slate-200 bg-white p-2 shadow-[0_35px_90px_-48px_rgba(15,23,42,0.38)] sm:rounded-[32px] sm:p-3">
            <div className="overflow-hidden rounded-[19px] bg-slate-50 sm:rounded-[24px]">
              <div className="flex h-12 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-rose-300" />
                  <span className="size-2.5 rounded-full bg-amber-300" />
                  <span className="size-2.5 rounded-full bg-emerald-300" />
                </div>
                <div className="flex h-7 w-[min(48%,280px)] items-center justify-center gap-1.5 rounded-md bg-slate-50 text-[10px] text-slate-400 sm:text-xs">
                  <Search size={11} /> northline.store
                </div>
                <div className="grid size-7 place-items-center rounded-md bg-emerald-50 text-emerald-800">
                  <ShoppingBag size={14} />
                </div>
              </div>
              <div className="grid min-h-[320px] grid-cols-1 sm:grid-cols-[1.05fr_0.95fr]">
                <div className="flex flex-col justify-center px-7 py-9 sm:px-12 sm:py-12">
                  <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-700">
                    New season · 2026
                  </span>
                  <h2 className="mt-4 max-w-sm text-4xl font-semibold leading-[0.98] tracking-[-0.065em] text-slate-950 sm:text-5xl">
                    Made to move. Built to last.
                  </h2>
                  <p className="mt-4 max-w-xs text-sm leading-6 text-slate-600">
                    Everyday pieces for the ones always going somewhere.
                  </p>
                  <span className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-xs font-semibold text-white">
                    Explore the collection <ArrowRight size={14} />
                  </span>
                </div>
                <div className="relative m-3 grid min-h-[260px] place-items-center overflow-hidden rounded-[18px] bg-[radial-gradient(circle_at_50%_35%,#d1fae5,transparent_39%),linear-gradient(145deg,#dbeafe,#ecfdf5_48%,#fef3c7)] sm:m-4 sm:min-h-[300px]">
                  <div className="absolute left-[13%] top-[15%] h-24 w-24 rounded-full bg-white/50 blur-2xl" />
                  <div className="absolute bottom-5 right-5 rounded-xl border border-white/70 bg-white/75 px-3 py-2 shadow-sm backdrop-blur">
                    <p className="text-[9px] font-semibold uppercase tracking-widest text-slate-500">The everyday edit</p>
                    <p className="mt-1 text-xs font-semibold text-slate-900">New arrivals <ArrowUpRight className="inline" size={12} /></p>
                  </div>
                  <div className="relative h-56 w-40 rotate-[-5deg] rounded-[36px_36px_22px_22px] bg-gradient-to-br from-emerald-800 via-emerald-700 to-slate-900 shadow-[18px_25px_40px_-20px_rgba(15,23,42,0.55)] sm:h-64 sm:w-48">
                    <div className="absolute inset-x-0 top-0 h-20 rounded-t-[36px] bg-gradient-to-b from-white/10 to-transparent" />
                    <div className="absolute left-1/2 top-7 h-8 w-14 -translate-x-1/2 rounded-b-2xl border-x-[5px] border-b-[5px] border-emerald-950/75" />
                    <div className="absolute inset-x-0 top-[48%] text-center text-[10px] font-bold uppercase tracking-[0.3em] text-emerald-50/80">
                      Northline
                    </div>
                  </div>
                  <div className="absolute left-[18%] top-[31%] h-20 w-14 rotate-12 rounded-[20px_20px_8px_8px] bg-gradient-to-br from-amber-100 to-orange-200 shadow-lg" />
                  <div className="absolute right-[20%] top-[27%] h-16 w-16 rounded-full border-[11px] border-white/70 shadow-md" />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3.5 sm:px-7">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                  <span className="grid size-6 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
                    <Zap size={13} />
                  </span>
                  Your storefront, ready to grow
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Preview · northline.store</span>
              </div>
            </div>
          </div>
          <p className="mt-4 text-center text-xs text-slate-400">
            A storefront should feel like your brand—not another app.
          </p>
        </div>
      </section>

      <section id="features" className="border-y border-slate-100 bg-[#f8faf9] px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Less stack. More store.</p>
            <h2 className="section-title mt-4">
              All the essentials.{" "}
              <span className="text-emerald-700">None of the baggage.</span>
            </h2>
            <p className="mt-5 text-base leading-7 text-slate-600">
              Your store already has enough to do. Keep the tools close, the experience quick, and the busywork out of the way.
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {features.map(({ icon: Icon, title, description }, index) => (
              <article
                key={title}
                className="group rounded-[24px] border border-slate-200/80 bg-white p-7 transition duration-200 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_20px_45px_-35px_rgba(5,150,105,0.5)] sm:p-8"
              >
                <span className={`grid size-12 place-items-center rounded-2xl ${index === 1 ? "bg-emerald-700 text-white" : "bg-emerald-50 text-emerald-800"}`}>
                  <Icon size={21} />
                </span>
                <h3 className="mt-6 text-lg font-semibold tracking-[-0.035em] text-slate-950">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
                <a href="#comparison" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 opacity-90 transition group-hover:gap-2.5">
                  See what&apos;s included <ChevronRight size={16} />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="comparison" className="px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
            <div>
              <p className="eyebrow">The difference is built in</p>
              <h2 className="section-title mt-4">
                Stop adding apps to fix your store.
              </h2>
            </div>
            <p className="max-w-xl text-base leading-7 text-slate-600 lg:justify-self-end">
              StorePulse brings the everyday growth tools under one roof, so you can spend less time stitching things together and more time building your brand.
            </p>
          </div>

          <div className="mt-10 overflow-hidden rounded-[24px] border border-slate-200 shadow-sm">
            <div className="grid grid-cols-[1.25fr_0.8fr_0.8fr] bg-slate-950 px-4 py-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-300 sm:px-7 sm:text-xs">
              <span>What your store needs</span>
              <span className="text-center text-emerald-300">StorePulse</span>
              <span className="text-center text-slate-400">Typical setup</span>
            </div>
            {comparisons.map(({ feature, detail, storepulse, shopify, icon: Icon }, index) => (
              <div
                key={feature}
                className={`grid grid-cols-[1.25fr_0.8fr_0.8fr] items-center gap-2 px-4 py-5 sm:px-7 sm:py-6 ${index < comparisons.length - 1 ? "border-b border-slate-100" : ""} ${index % 2 === 1 ? "bg-slate-50/70" : "bg-white"}`}
              >
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
                  <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-800 sm:grid">
                    <Icon size={18} />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-slate-950 sm:text-sm">{feature}</p>
                    <p className="mt-1 hidden text-xs text-slate-500 sm:block">{detail}</p>
                  </div>
                </div>
                <span className="flex items-center justify-center gap-1 text-center text-[10px] font-semibold text-emerald-800 sm:gap-2 sm:text-sm">
                  <CircleCheck size={15} className="shrink-0" /> {storepulse}
                </span>
                <span className="text-center text-[10px] font-medium text-slate-500 sm:text-sm">{shopify}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-right text-[11px] leading-5 text-slate-400">
            Feature availability can vary by plan and payment provider.
          </p>
        </div>
      </section>

      <section id="pricing" className="px-5 pb-20 sm:px-8 sm:pb-24">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[30px] bg-emerald-950 px-6 py-12 text-white sm:px-12 sm:py-16 lg:px-16">
          <div className="pointer-events-none absolute -right-10 -top-32 size-96 rounded-full border border-emerald-800/50" />
          <div className="pointer-events-none absolute -right-2 -top-24 size-80 rounded-full border border-emerald-800/50" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">Your next chapter starts here</p>
              <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.055em] sm:text-5xl">
                Make room for the business you&apos;re building.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-6 text-emerald-100/75 sm:text-base sm:leading-7">
                Launch with the essentials already connected. Add products, make it yours, and get ready for your first order.
              </p>
            </div>
            <Link href="/sign-up" className="button-light w-fit">
              Launch Store Free <ArrowRight size={17} />
            </Link>
          </div>
          <div className="relative mt-10 flex flex-wrap gap-x-7 gap-y-3 border-t border-emerald-800/70 pt-6 text-xs font-medium text-emerald-100/80 sm:text-sm">
            <span className="inline-flex items-center gap-2"><Check size={15} className="text-emerald-300" /> Start free</span>
            <span className="inline-flex items-center gap-2"><Check size={15} className="text-emerald-300" /> No app bloat</span>
            <span className="inline-flex items-center gap-2"><Check size={15} className="text-emerald-300" /> Built to scale</span>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-100 px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Link href="/" className="flex items-center gap-2 text-sm font-bold tracking-[-0.05em] text-slate-800">
            <span className="grid size-7 place-items-center rounded-lg bg-emerald-700 text-white"><ShoppingBag size={14} /></span>
            store<span className="text-emerald-700">pulse</span>
          </Link>
          <p className="text-xs text-slate-500">StorePulse Inc.</p>
          <a href="#top" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-emerald-800">
            Back to top <ArrowDown className="rotate-180" size={13} />
          </a>
        </div>
      </footer>
    </main>
  );
}
