import Link from "next/link";
import { ArrowUpRight, PackageOpen, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  getProductImages,
  getStorefrontRouteBase,
  getStorefrontStore,
} from "@/lib/storefront";
import { formatStorePrice } from "@/lib/storefront-format";
import { AddToCartButton } from "./storefront-client";

const PRODUCTS_PER_PAGE = 24;

export default async function StorefrontPage({
  params,
  searchParams,
}: {
  params: Promise<{ subdomain: string }>;
  searchParams: Promise<{ after?: string }>;
}) {
  const [{ subdomain }, query] = await Promise.all([params, searchParams]);
  const store = await getStorefrontStore(subdomain);
  if (!store) notFound();
  const routeBase = await getStorefrontRouteBase(store.subdomain);

  const cursorId = query.after;
  if (
    cursorId !== undefined &&
    (cursorId.length > 64 || !/^[a-zA-Z0-9_-]+$/.test(cursorId))
  ) {
    notFound();
  }
  if (cursorId) {
    const cursorProduct = await prisma.product.findFirst({
      where: { id: cursorId, storeId: store.id },
      select: { id: true },
    });
    if (!cursorProduct) notFound();
  }

  const pageProducts = await prisma.product.findMany({
    where: { storeId: store.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PRODUCTS_PER_PAGE + 1,
    ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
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
  const hasMoreProducts = pageProducts.length > PRODUCTS_PER_PAGE;
  const products = pageProducts.slice(0, PRODUCTS_PER_PAGE);
  const nextCursor = products.at(-1)?.id;

  return (
    <main data-booster-store-id={store.id}>
      <section className="relative isolate overflow-hidden bg-slate-950">
        <div
          aria-hidden="true"
          className="absolute -right-20 -top-40 size-[30rem] rounded-full opacity-20 blur-3xl"
          style={{ backgroundColor: "var(--store-primary)" }}
        />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_auto] lg:items-end lg:py-32">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/75">
              <Sparkles size={14} style={{ color: "var(--store-primary)" }} />
              Thoughtfully made, ready for you
            </p>
            <h1 className="mt-7 text-balance text-5xl font-semibold leading-[1.02] tracking-[-0.06em] text-white sm:text-6xl lg:text-7xl">
              {store.name}
            </h1>
            {store.tagline && (
              <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300 sm:text-xl">
                {store.tagline}
              </p>
            )}
            <a
              href="#products"
              className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white transition hover:brightness-110"
              style={{ backgroundColor: "var(--store-primary)" }}
            >
              Explore the collection <ArrowUpRight size={17} />
            </a>
          </div>
          <p className="hidden max-w-48 text-sm leading-6 text-slate-400 lg:block">
            A considered collection, selected with care and made to be part of
            your everyday.
          </p>
        </div>
      </section>

      <section
        id="products"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 sm:px-8 sm:py-20"
      >
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p
              className="text-xs font-semibold uppercase tracking-[0.18em]"
              style={{ color: "var(--store-primary)" }}
            >
              Shop the collection
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
              Made for your everyday
            </h2>
          </div>
          <p className="text-sm text-slate-500">A considered collection, selected with care.</p>
        </div>

        {products.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4">
            {products.map((product) => {
              const image = getProductImages(product.imagesJson)[0];
              return (
                <article key={product.id} className="group min-w-0">
                  <Link
                    href={`${routeBase}/product/${product.slug}`}
                    className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-slate-100"
                    aria-label={`View ${product.title}`}
                  >
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={image}
                        alt={product.title}
                        width={900}
                        height={1125}
                        loading={product === products[0] ? "eager" : "lazy"}
                        fetchPriority={product === products[0] ? "high" : "auto"}
                        decoding="async"
                        className="size-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-slate-300">
                        <PackageOpen size={36} strokeWidth={1.3} />
                      </div>
                    )}
                    {product.isBundle && (
                      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-slate-700 backdrop-blur">
                        Bundle
                      </span>
                    )}
                    {product.stock <= 0 && (
                      <span className="absolute inset-x-0 bottom-0 bg-slate-950/75 px-3 py-2 text-center text-xs font-medium text-white">
                        Sold out
                      </span>
                    )}
                  </Link>
                  <div className="pt-3">
                    <Link
                      href={`${routeBase}/product/${product.slug}`}
                      className="line-clamp-1 text-sm font-medium text-slate-900 hover:underline"
                    >
                      {product.title}
                    </Link>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-950">
                        {formatStorePrice(Number(product.price), store.currency)}
                      </span>
                      {product.compareAtPrice !== null &&
                        Number(product.compareAtPrice) > Number(product.price) && (
                          <span className="text-xs text-slate-400 line-through">
                            {formatStorePrice(
                              Number(product.compareAtPrice),
                              store.currency,
                            )}
                          </span>
                        )}
                    </div>
                    <AddToCartButton
                      product={{
                        id: product.id,
                        title: product.title,
                        slug: product.slug,
                        priceCents: Math.round(Number(product.price) * 100),
                        imageUrl: image ?? null,
                        stock: product.stock,
                      }}
                      className="mt-3 w-full"
                    />
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-300 px-6 py-20 text-center">
            <PackageOpen className="mx-auto text-slate-400" size={30} />
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              The collection is taking shape
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Check back soon to see what’s new.
            </p>
          </div>
        )}
        {hasMoreProducts && nextCursor && (
          <div className="mt-10 flex justify-center">
            <Link
              href={`${routeBase || ""}?after=${encodeURIComponent(nextCursor)}#products`}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-800"
            >
              Load more products
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
