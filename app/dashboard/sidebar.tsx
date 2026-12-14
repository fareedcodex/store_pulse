"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Boxes,
  ChevronDown,
  CircleHelp,
  Gauge,
  LayoutDashboard,
  Package,
  Settings2,
  ShoppingBag,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import { useState } from "react";
import LogoutButton from "@/app/dashboard/logout-button";

const navigation = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Products & Bundles", href: "/dashboard/products", icon: Boxes },
  { label: "Orders", href: "/dashboard/orders", icon: Package },
  { label: "AI SEO Studio", href: "/dashboard/seo", icon: Sparkles },
  { label: "Returns Portal", href: "/dashboard/returns", icon: Undo2 },
  { label: "Booster", href: "/dashboard/booster", icon: Gauge },
  { label: "Store Settings", href: "/dashboard/settings", icon: Settings2 },
];

export default function DashboardSidebar({
  store,
  storeId,
  userName,
  children,
}: {
  store: { name: string; subdomain: string; currency: string };
  storeId: string;
  userName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f7f9f8]" data-booster-store-id={storeId}>
      <header className="fixed inset-x-0 top-0 z-30 flex h-[68px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 lg:hidden">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-emerald-700 text-white">
            <ShoppingBag size={18} />
          </span>
          <span className="font-bold tracking-tight text-slate-950">
            store<span className="text-emerald-700">pulse</span>
          </span>
        </Link>
        <button
          type="button"
          className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-700"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        >
          {mobileOpen ? <X size={19} /> : <ChevronDown size={19} />}
        </button>
      </header>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Link href="/dashboard" className="flex h-[68px] items-center gap-2.5 border-b border-slate-100 px-6">
          <span className="grid size-9 place-items-center rounded-xl bg-emerald-700 text-white">
            <ShoppingBag size={18} />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-950">
            store<span className="text-emerald-700">pulse</span>
          </span>
        </Link>

        <div className="px-4 pt-5">
          <a
            href={`http://${store.subdomain}.localhost:3000`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-3 transition hover:border-emerald-200 hover:bg-emerald-50/40"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-800">
                <ShoppingBag size={16} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-slate-900">{store.name}</span>
                <span className="mt-0.5 block truncate text-[11px] text-slate-500">{store.subdomain}.localhost</span>
              </span>
            </span>
            <ArrowUpRight size={14} className="shrink-0 text-slate-400" />
          </a>
        </div>

        <p className="px-6 pb-2 pt-7 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
          Store management
        </p>
        <nav aria-label="Dashboard navigation" className="space-y-1 px-3">
          {navigation.map(({ label, href, icon: Icon }) => {
            const active =
              href === "/dashboard"
                ? pathname === href
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${
                  active
                    ? "bg-emerald-50 text-emerald-900"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"
                }`}
              >
                <Icon size={17} strokeWidth={active ? 2.2 : 1.8} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-slate-100 p-4">
          <Link
            href="/dashboard/help"
            className="mb-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-600 hover:bg-slate-50"
          >
            <CircleHelp size={17} /> Help & support
          </Link>
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800">{userName}</p>
              <p className="mt-0.5 text-[10px] text-slate-500">{store.currency} store</p>
            </div>
            <LogoutButton />
          </div>
        </div>
      </aside>

      <div className="min-h-screen pt-[68px] lg:pl-[264px] lg:pt-0">
        {children}
      </div>
    </div>
  );
}
