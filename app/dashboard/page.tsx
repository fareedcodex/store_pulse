import Link from "next/link";
import {
  ArrowUpRight,
  Boxes,
  CircleDollarSign,
  PackageCheck,
  ShoppingBag,
} from "lucide-react";
import { redirect } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { getServerUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getServerUser();
  if (!user) redirect("/sign-in");

  const store = await prisma.store.findFirst({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
  });
  if (!store) redirect("/onboarding");

  const [revenue, orderCount, activeProductCount, recentOrders] = await Promise.all([
    prisma.order.aggregate({
      where: { storeId: store.id, paymentStatus: "PAID" },
      _sum: { totalAmount: true },
    }),
    prisma.order.count({ where: { storeId: store.id } }),
    prisma.product.count({ where: { storeId: store.id, stock: { gt: 0 } } }),
    prisma.order.findMany({
      where: { storeId: store.id },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        totalAmount: true,
        paymentStatus: true,
        fulfillmentStatus: true,
        createdAt: true,
      },
    }),
  ]);
  const currencyFormat = new Intl.NumberFormat("en", {
    style: "currency",
    currency: store.currency,
    maximumFractionDigits: 2,
  });
  const storeUrl = `http://${store.subdomain}.localhost:3000`;

  return (
    <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8 sm:py-9">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div>
          <p className="eyebrow">Store overview</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
            Good to see you, {user.name.split(" ")[0]}.
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Here&apos;s what&apos;s happening with {store.name}.
          </p>
        </div>
        <a
          href={storeUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-800"
        >
          {store.subdomain}.localhost:3000 <ArrowUpRight size={15} />
        </a>
      </div>

      <section aria-label="Store metrics" className="mt-7 grid gap-4 sm:grid-cols-3">
        <MetricCard
          icon={CircleDollarSign}
          label="Total revenue"
          value={currencyFormat.format(Number(revenue._sum.totalAmount ?? 0))}
          supporting="Paid orders"
        />
        <MetricCard icon={ShoppingBag} label="Total orders" value={orderCount} supporting="All time" />
        <MetricCard
          icon={Boxes}
          label="Active products"
          value={activeProductCount}
          supporting="Currently in stock"
        />
      </section>

      <section className="mt-9 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-slate-950">Recent orders</h2>
            <p className="mt-1 text-xs text-slate-500">The latest activity from your store.</p>
          </div>
          <Link
            href="/dashboard/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950"
          >
            View orders <ArrowUpRight size={14} />
          </Link>
        </div>

        {recentOrders.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  <th className="px-6 py-3">Order</th>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Payment</th>
                  <th className="px-6 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="text-sm">
                    <td className="px-6 py-4 font-semibold text-slate-900">#{order.orderNumber}</td>
                    <td className="px-6 py-4 text-slate-700">{order.customerName}</td>
                    <td className="px-6 py-4 text-slate-500">
                      {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(order.createdAt)}
                    </td>
                    <td className="px-6 py-4">
                      <StatusPill value={order.paymentStatus} />
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-slate-900">
                      {currencyFormat.format(Number(order.totalAmount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-800">
              <PackageCheck size={21} />
            </span>
            <h3 className="mt-4 text-sm font-semibold text-slate-900">Your first order will show up here</h3>
            <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
              Share your live store link when you&apos;re ready. New orders will appear in this table.
            </p>
            <a href={storeUrl} target="_blank" rel="noreferrer" className="mt-4 text-xs font-semibold text-emerald-800 hover:text-emerald-950">
              Open your store <ArrowUpRight className="ml-1 inline" size={13} />
            </a>
          </div>
        )}
      </section>
    </main>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  supporting,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  supporting: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">{value}</p>
          <p className="mt-1 text-[11px] text-slate-500">{supporting}</p>
        </div>
        <span className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-800">
          <Icon size={18} />
        </span>
      </div>
    </article>
  );
}

function StatusPill({ value }: { value: string }) {
  const tone =
    value === "PAID" || value === "FULFILLED"
      ? "bg-emerald-50 text-emerald-800"
      : value === "FAILED" || value === "CANCELLED"
        ? "bg-rose-50 text-rose-700"
        : "bg-amber-50 text-amber-800";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${tone}`}>
      {value.toLowerCase().replaceAll("_", " ")}
    </span>
  );
}
