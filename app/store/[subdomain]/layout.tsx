import type { CSSProperties, ReactNode } from "react";
import { notFound } from "next/navigation";
import {
  getStorePrimaryColor,
  getStorefrontRouteBase,
  getStorefrontStore,
} from "@/lib/storefront";
import { StorefrontClient } from "./storefront-client";

export default async function StorefrontLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ subdomain: string }>;
}) {
  const { subdomain } = await params;
  const store = await getStorefrontStore(subdomain);
  if (!store) notFound();
  const routeBase = await getStorefrontRouteBase(store.subdomain);

  const style = {
    "--store-primary": getStorePrimaryColor(store.primaryColor),
  } as CSSProperties;

  return (
    <div className="min-h-screen bg-white text-slate-950" style={style}>
      <StorefrontClient
        storeId={store.id}
        storeName={store.name}
        currency={store.currency}
        routeBase={routeBase}
      >
        {children}
      </StorefrontClient>
    </div>
  );
}
