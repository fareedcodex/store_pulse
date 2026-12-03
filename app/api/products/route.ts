import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getAuthenticatedUser, isSameOriginRequest } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";
import { readJsonObject } from "@/lib/request-json";
import { recalculateBundleStock } from "@/lib/inventory-sync";
import { slugify } from "@/lib/store-validation";

export const runtime = "nodejs";

type BundleComponentInput = {
  productId: string;
  quantityRequired: number;
};

type ProductInput = {
  title: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  images: string[];
  isBundle: boolean;
  components: BundleComponentInput[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseProductInput(value: Record<string, unknown>):
  | { input: ProductInput }
  | { error: string } {
  const title = typeof value.title === "string" ? value.title.trim() : "";
  const description =
    typeof value.description === "string" ? value.description.trim() : "";
  const price = typeof value.price === "number" ? value.price : Number.NaN;
  const compareAtPrice =
    value.compareAtPrice === "" || value.compareAtPrice === null || value.compareAtPrice === undefined
      ? null
      : typeof value.compareAtPrice === "number"
        ? value.compareAtPrice
        : Number.NaN;
  const stock = typeof value.stock === "number" ? value.stock : Number.NaN;
  const isBundle = value.isBundle === true;

  if (!title || title.length > 160) return { error: "Product title must be 1–160 characters." };
  if (description.length > 10_000) return { error: "Description is too long." };
  if (!Number.isFinite(price) || price <= 0 || price > 100_000_000) {
    return { error: "Enter a valid product price." };
  }
  if (
    compareAtPrice !== null &&
    (!Number.isFinite(compareAtPrice) ||
      compareAtPrice < price ||
      compareAtPrice > 100_000_000)
  ) {
    return { error: "Compare-at price must be greater than or equal to the price." };
  }
  if (!Number.isSafeInteger(stock) || stock < 0 || stock > 1_000_000_000) {
    return { error: "Stock must be a non-negative whole number." };
  }

  const rawImages = value.images === undefined ? [] : value.images;
  if (
    !Array.isArray(rawImages) ||
    rawImages.length > 8 ||
    rawImages.some((image) => typeof image !== "string" || image.length > 2048)
  ) {
    return { error: "Provide up to 8 valid image URLs." };
  }
  const images: string[] = [];
  for (const rawImage of rawImages as string[]) {
    try {
      const url = new URL(rawImage);
      if (url.protocol !== "https:") return { error: "Product images must use HTTPS URLs." };
      images.push(url.toString());
    } catch {
      return { error: "One or more product image URLs are invalid." };
    }
  }

  const rawComponents = value.components === undefined ? [] : value.components;
  if (!Array.isArray(rawComponents) || rawComponents.length > 50) {
    return { error: "Choose up to 50 bundle components." };
  }
  const components: BundleComponentInput[] = [];
  const seenComponents = new Set<string>();
  for (const component of rawComponents) {
    if (!isRecord(component)) return { error: "Invalid bundle component." };
    const productId = component.productId;
    const quantityRequired = component.quantityRequired;
    if (
      typeof productId !== "string" ||
      !productId ||
      !Number.isSafeInteger(quantityRequired) ||
      (quantityRequired as number) < 1 ||
      (quantityRequired as number) > 9999 ||
      seenComponents.has(productId)
    ) {
      return { error: "Bundle components need unique products and quantities from 1 to 9,999." };
    }
    seenComponents.add(productId);
    components.push({ productId, quantityRequired: quantityRequired as number });
  }

  if (isBundle && components.length === 0) {
    return { error: "A bundle must include at least one component product." };
  }
  if (!isBundle && components.length > 0) {
    return { error: "Only bundle products can have components." };
  }

  return {
    input: {
      title,
      description,
      price: Math.round(price * 100) / 100,
      compareAtPrice:
        compareAtPrice === null ? null : Math.round(compareAtPrice * 100) / 100,
      stock,
      images,
      isBundle,
      components,
    },
  };
}

async function getOwnedStore(userId: string) {
  return prisma.store.findFirst({
    where: { ownerId: userId },
    orderBy: { createdAt: "desc" },
    select: { id: true, currency: true },
  });
}

async function validateComponents(
  storeId: string,
  components: BundleComponentInput[],
  parentProductId?: string,
) {
  if (components.some((component) => component.productId === parentProductId)) {
    return false;
  }
  if (components.length === 0) return true;
  const count = await prisma.product.count({
    where: {
      storeId,
      isBundle: false,
      id: { in: components.map((component) => component.productId) },
    },
  });
  return count === components.length;
}

async function createUniqueSlug(
  storeId: string,
  title: string,
  excludeProductId?: string,
) {
  const base = slugify(title);
  if (!base) return null;
  let slug = base;
  let suffix = 2;
  while (
    await prisma.product.findFirst({
      where: {
        storeId,
        slug,
        ...(excludeProductId ? { id: { not: excludeProductId } } : {}),
      },
      select: { id: true },
    })
  ) {
    slug = `${base.slice(0, 70)}-${suffix++}`;
  }
  return slug;
}

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const store = await getOwnedStore(user.id);
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  const products = await prisma.product.findMany({
    where: { storeId: store.id },
    orderBy: { createdAt: "desc" },
    include: {
      bundleItems: {
        include: {
          componentProduct: {
            select: { id: true, title: true, stock: true },
          },
        },
      },
      _count: { select: { includedIn: true } },
    },
  });
  return NextResponse.json({ products, currency: store.currency });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const body = await readJsonObject(request);
  if (!body.ok) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  const parsed = parseProductInput(body.value);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const store = await getOwnedStore(user.id);
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });
  if (!(await validateComponents(store.id, parsed.input.components))) {
    return NextResponse.json(
      { error: "Bundle components must be regular products in your store." },
      { status: 400 },
    );
  }

  const slug = await createUniqueSlug(store.id, parsed.input.title);
  if (!slug) return NextResponse.json({ error: "Product title needs letters or numbers." }, { status: 400 });

  try {
    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          storeId: store.id,
          title: parsed.input.title,
          slug,
          description: parsed.input.description,
          price: new Prisma.Decimal(parsed.input.price),
          compareAtPrice:
            parsed.input.compareAtPrice === null
              ? null
              : new Prisma.Decimal(parsed.input.compareAtPrice),
          stock: parsed.input.isBundle ? 0 : parsed.input.stock,
          imagesJson: parsed.input.images,
          isBundle: parsed.input.isBundle,
        },
      });

      if (parsed.input.isBundle) {
        await tx.bundleItem.createMany({
          data: parsed.input.components.map((component) => ({
            bundleProductId: created.id,
            componentProductId: component.productId,
            quantityRequired: component.quantityRequired,
          })),
        });
        await recalculateBundleStock(tx, store.id, [created.id]);
      }
      return created;
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "A product with that name already exists." }, { status: 409 });
    }
    console.error("Unable to create product:", error);
    return NextResponse.json({ error: "Unable to create product." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const body = await readJsonObject(request);
  if (!body.ok) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  const productId = body.value.id;
  if (typeof productId !== "string" || !productId) {
    return NextResponse.json({ error: "Product ID is required." }, { status: 400 });
  }
  const parsed = parseProductInput(body.value);
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const store = await getOwnedStore(user.id);
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });
  const current = await prisma.product.findFirst({
    where: { id: productId, storeId: store.id },
    include: { includedIn: { select: { bundleProductId: true } } },
  });
  if (!current) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  if (current.isBundle && !parsed.input.isBundle && current.includedIn.length > 0) {
    return NextResponse.json(
      { error: "A bundle used as a component cannot be changed into a regular product." },
      { status: 409 },
    );
  }
  if (
    !(await validateComponents(store.id, parsed.input.components, productId))
  ) {
    return NextResponse.json(
      { error: "Bundle components must be different regular products in your store." },
      { status: 400 },
    );
  }

  const slug = await createUniqueSlug(store.id, parsed.input.title, productId);
  if (!slug) return NextResponse.json({ error: "Product title needs letters or numbers." }, { status: 400 });

  try {
    const product = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id: productId },
        data: {
          title: parsed.input.title,
          slug,
          description: parsed.input.description,
          price: new Prisma.Decimal(parsed.input.price),
          compareAtPrice:
            parsed.input.compareAtPrice === null
              ? null
              : new Prisma.Decimal(parsed.input.compareAtPrice),
          stock: parsed.input.isBundle ? 0 : parsed.input.stock,
          imagesJson: parsed.input.images,
          isBundle: parsed.input.isBundle,
        },
      });

      await tx.bundleItem.deleteMany({ where: { bundleProductId: productId } });
      if (parsed.input.isBundle) {
        await tx.bundleItem.createMany({
          data: parsed.input.components.map((component) => ({
            bundleProductId: productId,
            componentProductId: component.productId,
            quantityRequired: component.quantityRequired,
          })),
        });
      }
      await recalculateBundleStock(tx, store.id, [
        ...current.includedIn.map((bundle) => bundle.bundleProductId),
        ...(parsed.input.isBundle ? [productId] : []),
      ]);
      return updated;
    });
    return NextResponse.json({ product });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "A product with that name already exists." }, { status: 409 });
    }
    console.error("Unable to update product:", error);
    return NextResponse.json({ error: "Unable to update product." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const body = await readJsonObject(request);
  if (!body.ok || typeof body.value.id !== "string") {
    return NextResponse.json({ error: "Product ID is required." }, { status: 400 });
  }
  const store = await getOwnedStore(user.id);
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  const product = await prisma.product.findFirst({
    where: { id: body.value.id, storeId: store.id },
    select: { id: true },
  });
  if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  const usedAsComponent = await prisma.bundleItem.findFirst({
    where: { componentProductId: product.id },
    select: { id: true },
  });
  if (usedAsComponent) {
    return NextResponse.json(
      { error: "Remove this product from its bundles before deleting it." },
      { status: 409 },
    );
  }

  await prisma.product.delete({ where: { id: product.id } });
  return NextResponse.json({ deleted: true });
}
