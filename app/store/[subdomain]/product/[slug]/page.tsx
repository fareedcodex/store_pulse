import Link from "next/link";
import { ArrowLeft, Check, Package, Truck } from "lucide-react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  getProductImages,
  getStorefrontRouteBase,
  getStorefrontStore,
} from "@/lib/storefront";
import { formatStorePrice } from "@/lib/storefront-format";
import { AddToCartButton } from "../../storefront-client";
import { ProductGallery } from "./product-gallery";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ subdomain: string; slug: string }>;
}) {
  const { subdomain, slug } = await params;
  const store = await getStorefrontStore(subdomain);
  if (!store) notFound();
  const routeBase = await getStorefrontRouteBase(store.subdomain);

  const product = await prisma.product.findFirst({
    where: { storeId: store.id, slug },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      price: true,
      compareAtPrice: true,
      stock: true,
      imagesJson: true,
      isBundle: true,
    },
  });
  if (!product) notFound();

  const images = getProductImages(product.imagesJson);
  const price = Number(product.price);
  const productForCart = {
    id: product.id,
    title: product.title,
    slug: product.slug,
    priceCents: Math.round(price * 100),
    imageUrl: images[0] ?? null,
    stock: product.stock,
  };
  const inStock = product.stock > 0;

  return (
    <main data-booster-store-id={store.id} className="mx-auto max-w-7xl px-5 py-7 pb-28 sm:px-8 sm:py-12 sm:pb-16">
      <Link
        href={`${routeBase || "/"}#products`}
        className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft size={14} /> Back to collection
      </Link>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
        <ProductGallery images={images} title={product.title} />

        <section className="lg:py-8">
          <div className="flex flex-wrap items-center gap-2">
            {product.isBundle && (
              <span
                className="rounded-full px-3 py-1 text-[10px] font-semibold"
                style={{
                  color: "var(--store-primary)",
                  backgroundColor: "color-mix(in srgb, var(--store-primary) 10%, white)",
                }}
              >
                Curated bundle
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold ${
                inStock ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"
              }`}
            >
              {inStock && <Check size={12} />}
              {inStock ? "In stock" : "Currently unavailable"}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-4xl">
            {product.title}
          </h1>
          <div className="mt-4 flex items-center gap-3">
            <span className="text-xl font-semibold text-slate-950">
              {formatStorePrice(price, store.currency)}
            </span>
            {product.compareAtPrice !== null &&
              Number(product.compareAtPrice) > price && (
                <span className="text-sm text-slate-400 line-through">
                  {formatStorePrice(Number(product.compareAtPrice), store.currency)}
                </span>
              )}
          </div>

          {product.description && (
            <div className="mt-7 whitespace-pre-line text-sm leading-7 text-slate-600">
              {product.description}
            </div>
          )}

          <div className="mt-8 hidden sm:block">
            <AddToCartButton product={productForCart} className="min-h-12 w-full text-sm" />
          </div>

          <div className="mt-7 grid gap-3 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="grid size-9 place-items-center rounded-xl bg-slate-50 text-slate-700">
                <Package size={16} />
              </span>
              {inStock ? `${product.stock} available` : "Out of stock"}
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="grid size-9 place-items-center rounded-xl bg-slate-50 text-slate-700">
                <Truck size={16} />
              </span>
              Carefully packed for delivery
            </div>
          </div>
        </section>
      </div>

      {store.stickyCartEnabled && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
          <div className="mx-auto flex max-w-lg items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">
                {product.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {formatStorePrice(price, store.currency)}
              </p>
            </div>
            <AddToCartButton
              product={productForCart}
              className="min-h-11 min-w-36 px-5 text-sm"
            />
          </div>
        </div>
      )}
    </main>
  );
}
