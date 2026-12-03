import { getServerUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = await getServerUser();
  if (!user) redirect("/sign-in");
  const store = await prisma.store.findFirst({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
  });
  if (!store) redirect("/onboarding");

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: { storeId: store.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.order.count({ where: { storeId: store.id } }),
  ]);
  const money = new Intl.NumberFormat("en", {
    style: "currency",
    currency: store.currency,
    maximumFractionDigits: 2,
  });

  return (
    <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8 sm:py-9">
      <p className="eyebrow">Store management</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Orders</h1>
      <p className="mt-2 text-sm text-slate-600">{total} orders received by {store.name}.</p>
      <section className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {orders.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  <th className="px-6 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Fulfillment</th>
                  <th className="px-6 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-6 py-4 font-semibold text-slate-900">#{order.orderNumber}</td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-slate-800">{order.customerName}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{order.customerEmail}</p>
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(order.createdAt)}
                    </td>
                    <td className="px-4 py-4"><Status status={order.paymentStatus} /></td>
                    <td className="px-4 py-4"><Status status={order.fulfillmentStatus} /></td>
                    <td className="px-6 py-4 text-right font-medium text-slate-900">
                      {money.format(Number(order.totalAmount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <h2 className="text-sm font-semibold text-slate-900">No orders yet</h2>
            <p className="mt-1 text-xs text-slate-500">When a customer checks out, the order will appear here.</p>
          </div>
        )}
      </section>
    </main>
  );
}

function Status({ status }: { status: string }) {
  const color =
    status === "PAID" || status === "FULFILLED"
      ? "bg-emerald-50 text-emerald-800"
      : status === "FAILED" || status === "CANCELLED"
        ? "bg-rose-50 text-rose-800"
        : "bg-amber-50 text-amber-800";
  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${color}`}>
      {status.toLowerCase().replaceAll("_", " ")}
    </span>
  );
}
