"use client";

import {
  ArrowUp,
  Boxes,
  ImagePlus,
  LoaderCircle,
  Package,
  Plus,
  Search,
  X,
} from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type BundleComponent = {
  componentProductId: string;
  quantityRequired: number;
  componentProduct: { id: string; title: string; stock: number };
};

type Product = {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: string | number;
  compareAtPrice: string | number | null;
  stock: number;
  imagesJson: unknown;
  isBundle: boolean;
  bundleItems: BundleComponent[];
  _count: { includedIn: number };
};

type ProductDraft = {
  title: string;
  description: string;
  price: string;
  compareAtPrice: string;
  stock: string;
  imageUrl: string;
  isBundle: boolean;
};

const EMPTY_DRAFT: ProductDraft = {
  title: "",
  description: "",
  price: "",
  compareAtPrice: "",
  stock: "10",
  imageUrl: "",
  isBundle: false,
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [currency, setCurrency] = useState("USD");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT);
  const [components, setComponents] = useState<Record<string, number>>({});

  const loadProducts = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/products", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to load products.");
      setProducts(result.products);
      setCurrency(result.currency);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => !term || product.title.toLowerCase().includes(term));
  }, [products, search]);

  const componentProducts = products.filter(
    (product) => !product.isBundle && product.id !== editing?.id,
  );
  const formatMoney = useMemo(
    () =>
      new Intl.NumberFormat("en", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }),
    [currency],
  );

  function openCreate() {
    setEditing(null);
    setDraft(EMPTY_DRAFT);
    setComponents({});
    setError("");
    setModalOpen(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    const imageUrl =
      Array.isArray(product.imagesJson) && typeof product.imagesJson[0] === "string"
        ? product.imagesJson[0]
        : "";
    setDraft({
      title: product.title,
      description: product.description,
      price: String(product.price),
      compareAtPrice:
        product.compareAtPrice === null ? "" : String(product.compareAtPrice),
      stock: String(product.stock),
      imageUrl,
      isBundle: product.isBundle,
    });
    setComponents(
      Object.fromEntries(
        product.bundleItems.map((component) => [
          component.componentProductId,
          component.quantityRequired,
        ]),
      ),
    );
    setError("");
    setModalOpen(true);
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const componentList = Object.entries(components).map(
      ([productId, quantityRequired]) => ({ productId, quantityRequired }),
    );
    try {
      const response = await fetch("/api/products", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editing ? { id: editing.id } : {}),
          title: draft.title,
          description: draft.description,
          price: Number(draft.price),
          compareAtPrice: draft.compareAtPrice ? Number(draft.compareAtPrice) : null,
          stock: Number(draft.stock),
          images: draft.imageUrl.trim() ? [draft.imageUrl.trim()] : [],
          isBundle: draft.isBundle,
          components: draft.isBundle ? componentList : [],
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to save product.");
      setModalOpen(false);
      setNotice(editing ? "Product updated." : "Product created.");
      await loadProducts();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save product.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Delete "${product.title}"? This cannot be undone.`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/products", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: product.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to delete product.");
      setNotice("Product deleted.");
      await loadProducts();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete product.");
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8 sm:py-9">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Catalog</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
            Products &amp; Bundles
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Keep your catalog and component inventory in one place.
          </p>
        </div>
        <button type="button" className="button-primary w-fit" onClick={openCreate}>
          <Plus size={17} /> Add product
        </button>
      </div>

      {error && !modalOpen && <p className="form-error mt-5" role="alert">{error}</p>}
      {notice && !modalOpen && (
        <div className="mt-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {notice}
          <button type="button" aria-label="Dismiss notice" onClick={() => setNotice("")}><X size={15} /></button>
        </div>
      )}

      <section className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-950">All products</h2>
            <p className="mt-1 text-xs text-slate-500">{products.length} products in your catalog</p>
          </div>
          <label className="relative block w-full sm:max-w-xs">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              placeholder="Search products"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><LoaderCircle className="animate-spin text-emerald-700" /></div>
        ) : visibleProducts.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  <th className="px-5 py-3 sm:px-6">Product</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Inventory</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-5 py-3 text-right sm:px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleProducts.map((product) => {
                  const image =
                    Array.isArray(product.imagesJson) && typeof product.imagesJson[0] === "string"
                      ? product.imagesJson[0]
                      : null;
                  return (
                    <tr key={product.id} className="text-sm">
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center gap-3">
                          {image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={image} alt="" className="size-10 rounded-lg bg-slate-100 object-cover" />
                          ) : (
                            <span className="grid size-10 place-items-center rounded-lg bg-emerald-50 text-emerald-800"><Package size={17} /></span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">{product.title}</p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">/{product.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${product.isBundle ? "bg-violet-50 text-violet-800" : "bg-slate-100 text-slate-700"}`}>
                          {product.isBundle ? "Bundle" : "Product"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={product.stock <= 5 ? "font-semibold text-amber-700" : "text-slate-700"}>
                          {product.stock} in stock
                        </span>
                        {product.isBundle && (
                          <span className="mt-1 block text-[10px] text-slate-400">
                            {product.bundleItems.length} components
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-800">{formatMoney.format(Number(product.price))}</td>
                      <td className="px-5 py-3.5 text-right sm:px-6">
                        <div className="inline-flex items-center gap-3">
                          <button type="button" onClick={() => openEdit(product)} className="text-xs font-semibold text-emerald-800 hover:text-emerald-950">Edit</button>
                          <button type="button" onClick={() => void deleteProduct(product)} className="text-xs font-semibold text-rose-700 hover:text-rose-900">Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-800"><Boxes size={21} /></span>
            <h3 className="mt-4 text-sm font-semibold text-slate-950">{search ? "No matching products" : "Your catalog is ready for its first product"}</h3>
            <p className="mt-1 text-xs text-slate-500">Add products individually or build a bundle from your catalog.</p>
            {!search && <button type="button" onClick={openCreate} className="mt-4 text-xs font-semibold text-emerald-800">Add your first product</button>}
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/45 p-3 sm:p-6">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            className="my-auto max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
              <div>
                <p className="eyebrow">{editing ? "Update catalog" : "Catalog setup"}</p>
                <h2 id="product-modal-title" className="mt-1 text-lg font-semibold text-slate-950">
                  {editing ? "Edit product" : "Add a product"}
                </h2>
              </div>
              <button type="button" aria-label="Close dialog" onClick={() => setModalOpen(false)} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            </div>

            <form onSubmit={saveProduct} className="space-y-5 px-5 py-5 sm:px-7">
              <label className="form-label">
                Product name
                <input className="form-input" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} maxLength={160} required />
              </label>
              <label className="form-label">
                Description
                <textarea className="form-input min-h-24 resize-y" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} maxLength={10_000} />
              </label>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="form-label">
                  Price ({currency})
                  <input className="form-input" type="number" inputMode="decimal" min="0.01" step="0.01" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} required />
                </label>
                <label className="form-label">
                  Compare-at price
                  <input className="form-input" type="number" inputMode="decimal" min="0" step="0.01" value={draft.compareAtPrice} onChange={(event) => setDraft({ ...draft, compareAtPrice: event.target.value })} placeholder="Optional" />
                </label>
                <label className="form-label">
                  {draft.isBundle ? "Available bundle stock" : "Stock"}
                  <input className="form-input" type="number" min="0" step="1" value={draft.stock} onChange={(event) => setDraft({ ...draft, stock: event.target.value })} disabled={draft.isBundle} required />
                </label>
              </div>

              <label className="form-label">
                Product image URL
                <span className="relative block">
                  <ImagePlus size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input className="form-input pl-9" type="url" value={draft.imageUrl} onChange={(event) => setDraft({ ...draft, imageUrl: event.target.value })} placeholder="https://…" />
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                <input type="checkbox" className="mt-0.5 size-4 accent-emerald-700" checked={draft.isBundle} onChange={(event) => {
                  const isBundle = event.target.checked;
                  setDraft({ ...draft, isBundle, stock: isBundle ? "0" : draft.stock });
                  if (!isBundle) setComponents({});
                }} />
                <span>
                  <span className="block text-sm font-semibold text-slate-900">Create as a bundle</span>
                  <span className="mt-1 block text-xs leading-5 text-slate-600">
                    Bundle availability follows the lowest component inventory.
                  </span>
                </span>
              </label>

              {draft.isBundle && (
                <fieldset className="rounded-xl border border-slate-200 p-4">
                  <legend className="px-1 text-sm font-semibold text-slate-900">Bundle components</legend>
                  <p className="mb-3 text-xs leading-5 text-slate-500">
                    Select the products included in one bundle and set the quantity used.
                  </p>
                  {componentProducts.length ? (
                    <div className="max-h-56 space-y-2 overflow-y-auto">
                      {componentProducts.map((product) => {
                        const selected = components[product.id] !== undefined;
                        return (
                          <div key={product.id} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2.5">
                            <input
                              type="checkbox"
                              className="size-4 accent-emerald-700"
                              checked={selected}
                              onChange={(event) => {
                                const next = { ...components };
                                if (event.target.checked) next[product.id] = 1;
                                else delete next[product.id];
                                setComponents(next);
                              }}
                              aria-label={`Include ${product.title}`}
                            />
                            <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{product.title}</span>
                            <span className="hidden text-[10px] text-slate-500 sm:inline">{product.stock} available</span>
                            {selected && (
                              <label className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                                Qty
                                <input
                                  type="number"
                                  min="1"
                                  max="9999"
                                  value={components[product.id]}
                                  onChange={(event) => setComponents({
                                    ...components,
                                    [product.id]: Math.max(1, Number(event.target.value) || 1),
                                  })}
                                  className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-emerald-600"
                                />
                              </label>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Add a regular product before creating a bundle.</p>
                  )}
                  {Object.keys(components).length === 0 && componentProducts.length > 0 && (
                    <p className="mt-2 text-xs text-rose-700">Select at least one component product.</p>
                  )}
                </fieldset>
              )}

              {error && <p className="form-error" role="alert">{error}</p>}
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button type="button" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="button-primary" disabled={saving || (draft.isBundle && Object.keys(components).length === 0)}>
                  {saving ? <><LoaderCircle size={16} className="animate-spin" /> Saving…</> : <>{editing ? "Save changes" : "Save product"} <ArrowUp size={15} className="rotate-45" /></>}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
