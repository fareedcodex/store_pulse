import { ArrowLeft, RotateCcw, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStorefrontRouteBase, getStorefrontStore } from "@/lib/storefront";
import { ReturnsForm } from "./returns-form";

export default async function StoreReturnsPage({
  params,
}: {
  params: Promise<{ subdomain: string }>;
}) {
  const { subdomain } = await params;
  const store = await getStorefrontStore(subdomain);
  if (!store) notFound();
  const routeBase = await getStorefrontRouteBase(store.subdomain);

  return (
    <main data-booster-store-id={store.id} className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-20">
      <Link
        href={routeBase || "/"}
        className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft size={14} /> Back to {store.name}
      </Link>
      <div className="mt-9">
        <span
          className="grid size-12 place-items-center rounded-2xl"
          style={{
            color: "var(--store-primary)",
            backgroundColor: "color-mix(in srgb, var(--store-primary) 10%, white)",
          }}
        >
          <RotateCcw size={21} />
        </span>
        <p
          className="mt-6 text-xs font-semibold uppercase tracking-[0.18em]"
          style={{ color: "var(--store-primary)" }}
        >
          Customer care
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
          Start a return
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">
          Enter the details from your order and tell {store.name} how they can
          help. We’ll send your request directly to their team.
        </p>
      </div>

      <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <ReturnsForm subdomain={store.subdomain} />
      </div>
      <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-slate-500">
        <ShieldCheck className="mt-0.5 shrink-0" size={15} />
        Your order details are only used to verify and process this request.
      </p>
    </main>
  );
}
