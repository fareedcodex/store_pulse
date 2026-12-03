"use client";

import {
  Check,
  ChevronRight,
  LoaderCircle,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

type SeoProduct = {
  id: string;
  title: string;
  description: string;
  seoTitle: string | null;
  seoDescription: string | null;
  stock: number;
};

type SeoUpdate = {
  productId: string;
  title: string;
  before: {
    seoTitle: string | null;
    seoDescription: string | null;
    description: string;
  };
  after: {
    seoTitle: string;
    seoDescription: string;
    description: string;
  };
};

export default function SeoStudioPage() {
  const [products, setProducts] = useState<SeoProduct[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [updates, setUpdates] = useState<SeoUpdate[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadProducts = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/seo/optimize", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to load products.");
      setProducts(result.products);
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

  function toggleSelection(id: string) {
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((value) => value !== id);
      if (current.length >= 20) {
        setError("Optimize up to 20 products at a time.");
        return current;
      }
      setError("");
      return [...current, id];
    });
  }

  function toggleVisibleSelection() {
    const visibleIds = visibleProducts.slice(0, 20).map((product) => product.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    setSelectedIds((current) =>
      allSelected
        ? current.filter((id) => !visibleIds.includes(id))
        : [...new Set([...current, ...visibleIds])].slice(0, 20),
    );
    setError("");
  }

  async function generate() {
    if (selectedIds.length === 0) return;
    setGenerating(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/seo/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productIds: selectedIds }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to generate SEO updates.");
      setUpdates(result.updates);
      setModalOpen(true);
    } catch (generationError) {
      setError(
        generationError instanceof Error
          ? generationError.message
          : "Unable to generate SEO updates.",
      );
    } finally {
      setGenerating(false);
    }
  }

  function editUpdate(
    productId: string,
    field: keyof SeoUpdate["after"],
    value: string,
  ) {
    setUpdates((current) =>
      current.map((update) =>
        update.productId === productId
          ? { ...update, after: { ...update.after, [field]: value } }
          : update,
      ),
    );
  }

  async function publish() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/seo/optimize", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          updates: updates.map((update) => ({
            productId: update.productId,
            ...update.after,
          })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to publish SEO updates.");
      setNotice(`SEO content saved for ${result.saved} products.`);
      setSelectedIds([]);
      setModalOpen(false);
      setUpdates([]);
      await loadProducts();
    } catch (publishError) {
      setError(
        publishError instanceof Error
          ? publishError.message
          : "Unable to publish SEO updates.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8 sm:py-9">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="eyebrow">Built-in growth tools</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
            AI SEO Studio
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Refresh product descriptions and search snippets in batches. Review every suggestion before saving.
          </p>
        </div>
        <button
          type="button"
          className="button-primary w-fit"
          onClick={() => void generate()}
          disabled={generating || selectedIds.length === 0}
        >
          {generating ? (
            <><LoaderCircle size={16} className="animate-spin" /> Optimizing…</>
          ) : (
            <><Sparkles size={16} /> Optimize selected with AI <ChevronRight size={15} /></>
          )}
        </button>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          {selectedIds.length} selected · Up to 20 products per optimization
        </p>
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

      {error && !modalOpen && <p className="form-error mt-4" role="alert">{error}</p>}
      {notice && (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {notice}
          <button type="button" aria-label="Dismiss notice" onClick={() => setNotice("")}><X size={15} /></button>
        </div>
      )}

      <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex justify-center py-16"><LoaderCircle className="animate-spin text-emerald-700" /></div>
        ) : products.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Sparkles className="mx-auto text-emerald-700" size={24} />
            <h2 className="mt-4 text-sm font-semibold text-slate-900">No products to optimize yet</h2>
            <p className="mt-1 text-xs text-slate-500">Add products to your catalog and they will appear here.</p>
          </div>
        ) : visibleProducts.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-slate-500">No products match your search.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left">
              <thead className="bg-slate-50 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  <th className="w-12 px-5 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select visible products"
                      className="size-4 accent-emerald-700"
                      checked={
                        visibleProducts.length > 0 &&
                        visibleProducts.slice(0, 20).every((product) => selectedIds.includes(product.id))
                      }
                      onChange={toggleVisibleSelection}
                    />
                  </th>
                  <th className="px-3 py-3">Product</th>
                  <th className="px-4 py-3">Current SEO title</th>
                  <th className="px-4 py-3">Current meta description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleProducts.map((product) => (
                  <tr key={product.id} className="align-top text-sm hover:bg-slate-50/50">
                    <td className="px-5 py-4">
                      <input
                        type="checkbox"
                        aria-label={`Select ${product.title}`}
                        className="mt-0.5 size-4 accent-emerald-700"
                        checked={selectedIds.includes(product.id)}
                        onChange={() => toggleSelection(product.id)}
                      />
                    </td>
                    <td className="px-3 py-4">
                      <p className="font-semibold text-slate-900">{product.title}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{product.stock} in stock</p>
                    </td>
                    <td className="max-w-[240px] px-4 py-4 text-xs leading-5 text-slate-600">
                      {product.seoTitle || <span className="italic text-slate-400">Not set</span>}
                    </td>
                    <td className="max-w-[340px] px-4 py-4 text-xs leading-5 text-slate-600">
                      {product.seoDescription || <span className="italic text-slate-400">Not set</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-6">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="seo-review-title"
            className="my-auto max-h-[94vh] w-full max-w-6xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
              <div>
                <p className="eyebrow">Review before saving</p>
                <h2 id="seo-review-title" className="mt-1 text-lg font-semibold text-slate-950">
                  Before and after · {updates.length} products
                </h2>
              </div>
              <button type="button" aria-label="Close preview" onClick={() => setModalOpen(false)} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            </div>

            <div className="space-y-5 p-4 sm:p-7">
              {updates.map((update) => (
                <article key={update.productId} className="overflow-hidden rounded-xl border border-slate-200">
                  <h3 className="border-b border-slate-100 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900">
                    {update.title}
                  </h3>
                  <div className="grid md:grid-cols-2">
                    <div className="space-y-4 border-b border-slate-100 p-4 md:border-b-0 md:border-r">
                      <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">Current content</p>
                      <PreviewField label="SEO title" value={update.before.seoTitle} />
                      <PreviewField label="Meta description" value={update.before.seoDescription} />
                      <PreviewField label="Product description" value={update.before.description} tall />
                    </div>
                    <div className="space-y-4 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-800">AI suggestion · editable</p>
                      <label className="form-label text-xs">
                        SEO title <span className="font-normal text-slate-400">{update.after.seoTitle.length}/60</span>
                        <input
                          className="form-input text-xs"
                          maxLength={60}
                          value={update.after.seoTitle}
                          onChange={(event) => editUpdate(update.productId, "seoTitle", event.target.value)}
                        />
                      </label>
                      <label className="form-label text-xs">
                        Meta description <span className="font-normal text-slate-400">{update.after.seoDescription.length}/155</span>
                        <textarea
                          className="form-input min-h-20 resize-y text-xs"
                          maxLength={155}
                          value={update.after.seoDescription}
                          onChange={(event) => editUpdate(update.productId, "seoDescription", event.target.value)}
                        />
                      </label>
                      <label className="form-label text-xs">
                        Product description
                        <textarea
                          className="form-input min-h-36 resize-y text-xs leading-5"
                          maxLength={8000}
                          value={update.after.description}
                          onChange={(event) => editUpdate(update.productId, "description", event.target.value)}
                        />
                      </label>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              {error ? <p className="form-error" role="alert">{error}</p> : <p className="text-xs text-slate-500">Only the reviewed fields will be updated.</p>}
              <div className="flex justify-end gap-2">
                <button type="button" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" onClick={() => setModalOpen(false)}>
                  Keep editing
                </button>
                <button type="button" className="button-primary" onClick={() => void publish()} disabled={saving}>
                  {saving ? <><LoaderCircle size={16} className="animate-spin" /> Saving…</> : <><Check size={16} /> Save approved updates</>}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function PreviewField({
  label,
  value,
  tall = false,
}: {
  label: string;
  value: string | null;
  tall?: boolean;
}) {
  return (
    <div>
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-700 ${tall ? "max-h-48 overflow-y-auto" : "min-h-10"}`}>
        {value || <span className="italic text-slate-400">Not set</span>}
      </p>
    </div>
  );
}
