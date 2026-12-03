"use client";

import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { formatStorePrice } from "@/lib/storefront-format";

type CartProduct = {
  id: string;
  title: string;
  slug: string;
  priceCents: number;
  imageUrl: string | null;
  stock: number;
};

type CartLine = CartProduct & { quantity: number };

type CartContextValue = {
  items: CartLine[];
  addItem: (product: CartProduct) => void;
  changeQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  openCart: () => void;
  currency: string;
};

const CartContext = createContext<CartContextValue | null>(null);

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.slug === "string" &&
    typeof item.priceCents === "number" &&
    typeof item.stock === "number" &&
    typeof item.quantity === "number" &&
    (typeof item.imageUrl === "string" || item.imageUrl === null)
  );
}

export function useStoreCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("Store cart components must be inside StorefrontClient.");
  return context;
}

export function StorefrontClient({
  children,
  storeId,
  storeName,
  currency,
  routeBase,
}: {
  children: ReactNode;
  storeId: string;
  storeName: string;
  currency: string;
  routeBase: string;
}) {
  const [items, setItems] = useState<CartLine[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const storageKey = `storepulse-cart-${storeId}`;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setItems(parsed.filter(isCartLine).filter((item) => item.quantity > 0));
        }
      }
    } catch {
      setStorageError(true);
    } finally {
      setLoaded(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      setStorageError(true);
    }
  }, [items, loaded, storageKey]);

  const addItem = useCallback((product: CartProduct) => {
    if (product.stock < 1) return;
    setItems((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (!existing) return [...current, { ...product, quantity: 1 }];
      return current.map((item) =>
        item.id === product.id
          ? { ...item, ...product, quantity: Math.min(item.quantity + 1, product.stock) }
          : item,
      );
    });
    setDrawerOpen(true);
  }, []);

  const changeQuantity = useCallback((id: string, quantity: number) => {
    setItems((current) =>
      current
        .map((item) => ({
          ...item,
          quantity: Math.min(Math.max(0, quantity), item.stock),
        }))
        .filter((item) => item.id !== id || item.quantity > 0),
    );
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const context = useMemo<CartContextValue>(
    () => ({
      items,
      addItem,
      changeQuantity,
      removeItem,
      openCart: () => setDrawerOpen(true),
      currency,
    }),
    [items, addItem, changeQuantity, removeItem, currency],
  );
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const subtotalCents = items.reduce(
    (total, item) => total + item.priceCents * item.quantity,
    0,
  );
  const homeHref = routeBase || "/";
  const returnsHref = `${routeBase}/returns`;

  return (
    <CartContext.Provider value={context}>
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link
            href={homeHref}
            className="max-w-[65%] truncate text-lg font-semibold tracking-tight text-slate-950"
          >
            {storeName}
          </Link>
          <nav className="flex items-center gap-3 sm:gap-6">
            <Link
              href={`${homeHref}#products`}
              className="hidden text-sm font-medium text-slate-600 hover:text-slate-950 sm:block"
            >
              Shop
            </Link>
            <Link
              href={returnsHref}
              className="hidden text-sm font-medium text-slate-600 hover:text-slate-950 sm:block"
            >
              Returns
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="relative grid size-10 place-items-center rounded-xl text-slate-700 transition hover:bg-slate-100"
              aria-label={`Open cart, ${itemCount} ${itemCount === 1 ? "item" : "items"}`}
            >
              <ShoppingBag size={19} />
              {itemCount > 0 && (
                <span
                  className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-bold text-white"
                  style={{ backgroundColor: "var(--store-primary)" }}
                >
                  {itemCount}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      {children}

      <footer className="border-t border-slate-100">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>{storeName}</span>
          <span>Thoughtfully built for better shopping.</span>
        </div>
      </footer>

      {drawerOpen && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close cart"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 size-full cursor-default bg-slate-950/40 backdrop-blur-[2px]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 id="cart-title" className="text-lg font-semibold text-slate-950">
                  Your bag
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {itemCount} {itemCount === 1 ? "item" : "items"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close cart"
                className="grid size-10 place-items-center rounded-full text-slate-600 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>
            {storageError && (
              <p role="status" className="bg-amber-50 px-5 py-2 text-xs text-amber-900">
                Cart changes could not be saved in this browser.
              </p>
            )}
            <div className="flex-1 overflow-y-auto px-5">
              {items.length ? (
                <ul className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <li key={item.id} className="flex gap-4 py-5">
                      <Link
                        href={`${routeBase}/product/${item.slug}`}
                        onClick={() => setDrawerOpen(false)}
                        className="size-20 shrink-0 overflow-hidden rounded-xl bg-slate-100"
                      >
                        {item.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.imageUrl}
                            alt=""
                            className="size-full object-cover"
                          />
                        ) : (
                          <span className="grid size-full place-items-center text-slate-300">
                            <ShoppingBag size={22} />
                          </span>
                        )}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <Link
                            href={`${routeBase}/product/${item.slug}`}
                            onClick={() => setDrawerOpen(false)}
                            className="line-clamp-2 text-sm font-medium text-slate-900 hover:underline"
                          >
                            {item.title}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove ${item.title}`}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-slate-950">
                          {formatStorePrice(item.priceCents / 100, currency)}
                        </p>
                        <div className="mt-2 inline-flex items-center rounded-lg border border-slate-200">
                          <button
                            type="button"
                            onClick={() => changeQuantity(item.id, item.quantity - 1)}
                            aria-label={`Decrease quantity of ${item.title}`}
                            className="grid size-8 place-items-center text-slate-600 hover:bg-slate-50"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="min-w-8 text-center text-xs font-medium">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeQuantity(item.id, item.quantity + 1)}
                            disabled={item.quantity >= item.stock}
                            aria-label={`Increase quantity of ${item.title}`}
                            className="grid size-8 place-items-center text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="grid h-full content-center justify-items-center text-center">
                  <span className="grid size-14 place-items-center rounded-2xl bg-slate-100 text-slate-500">
                    <ShoppingBag size={23} />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold text-slate-900">
                    Your bag is empty
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Find something you’ll love in the collection.
                  </p>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold"
                    style={{ color: "var(--store-primary)" }}
                  >
                    Continue shopping <ArrowRight size={15} />
                  </button>
                </div>
              )}
            </div>
            {items.length > 0 && (
              <div className="border-t border-slate-200 px-5 py-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-600">Subtotal</span>
                  <span className="text-lg font-semibold text-slate-950">
                    {formatStorePrice(subtotalCents / 100, currency)}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Shipping and taxes are calculated at checkout.
                </p>
                <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2.5 text-center text-xs text-slate-600">
                  Checkout is not available yet. Your bag is saved on this device.
                </p>
              </div>
            )}
          </aside>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function AddToCartButton({
  product,
  className = "",
}: {
  product: CartProduct;
  className?: string;
}) {
  const { addItem } = useStoreCart();
  const [added, setAdded] = useState(false);
  const soldOut = product.stock < 1;

  function add() {
    if (soldOut) return;
    addItem(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
  }

  return (
    <button
      type="button"
      onClick={add}
      disabled={soldOut}
      className={`inline-flex min-h-10 items-center justify-center rounded-xl px-3 text-xs font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 ${className}`}
      style={soldOut ? undefined : { backgroundColor: "var(--store-primary)" }}
    >
      {soldOut ? "Sold out" : added ? "Added to bag" : "Add to bag"}
    </button>
  );
}
