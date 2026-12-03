import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type SoldProduct = {
  productId: string;
  quantity: number;
};

export class InsufficientInventoryError extends Error {
  constructor(productId: string) {
    super(`Insufficient stock for product ${productId}.`);
    this.name = "InsufficientInventoryError";
  }
}

function getSoldProducts(itemsJson: Prisma.JsonValue): SoldProduct[] {
  if (!Array.isArray(itemsJson)) {
    throw new Error("Order items must be a list of products.");
  }
  return itemsJson.map((item) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      throw new Error("Order items must include product IDs and positive integer quantities.");
    }
    const productId = item.productId;
    const quantity = item.quantity;
    if (
      typeof productId !== "string" ||
      typeof quantity !== "number" ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1
    ) {
      throw new Error("Order items must include product IDs and positive integer quantities.");
    }
    return { productId, quantity };
  });
}

export async function recalculateBundleStock(
  tx: Prisma.TransactionClient,
  storeId: string,
  bundleProductIds: string[],
): Promise<Map<string, number>> {
  const ids = [...new Set(bundleProductIds)];
  if (ids.length === 0) return new Map();

  const bundles = await tx.product.findMany({
    where: { id: { in: ids }, storeId, isBundle: true },
    include: { bundleItems: true },
  });
  if (bundles.length !== ids.length) {
    throw new Error("One or more bundle products do not belong to this store.");
  }

  const componentIds = [
    ...new Set(bundles.flatMap((bundle) =>
      bundle.bundleItems.map((item) => item.componentProductId),
    )),
  ];
  const components = await tx.product.findMany({
    where: { id: { in: componentIds }, storeId },
    select: { id: true, stock: true },
  });
  const componentStock = new Map(components.map((product) => [product.id, product.stock]));
  const availableByBundle = new Map<string, number>();

  for (const bundle of bundles) {
    const available =
      bundle.bundleItems.length === 0
        ? 0
        : Math.min(
            ...bundle.bundleItems.map((item) => {
              const stock = componentStock.get(item.componentProductId);
              if (stock === undefined || item.quantityRequired < 1) {
                throw new Error("Bundle contains an invalid component.");
              }
              return Math.floor(stock / item.quantityRequired);
            }),
          );
    availableByBundle.set(bundle.id, available);
    await tx.product.update({
      where: { id: bundle.id },
      data: { stock: available },
    });
  }

  return availableByBundle;
}

export async function syncBundleInventoryForOrder(
  orderId: string,
): Promise<{
  alreadySynced: boolean;
  adjustedProducts: number;
  bundleStocks: Record<string, number>;
}> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const order = await tx.order.findUnique({
            where: { id: orderId },
            select: {
              id: true,
              storeId: true,
              paymentStatus: true,
              inventorySyncedAt: true,
              itemsJson: true,
            },
          });
          if (!order) throw new Error("Order not found.");
          if (order.inventorySyncedAt) {
            return { alreadySynced: true, adjustedProducts: 0, bundleStocks: {} };
          }
          if (order.paymentStatus !== "PAID") {
            throw new Error("Inventory can only be synchronized for paid orders.");
          }

          const soldProducts = getSoldProducts(order.itemsJson);
          const quantities = new Map<string, number>();
          for (const item of soldProducts) {
            const total = (quantities.get(item.productId) ?? 0) + item.quantity;
            if (!Number.isSafeInteger(total)) {
              throw new Error("An order contains an invalid total product quantity.");
            }
            quantities.set(item.productId, total);
          }

          const products = await tx.product.findMany({
            where: { id: { in: [...quantities.keys()] }, storeId: order.storeId },
            include: { bundleItems: true },
          });
          if (products.length !== quantities.size) {
            throw new Error("An order product does not belong to this store.");
          }

          const adjustments = new Map<string, number>();
          const soldBundleIds: string[] = [];
          for (const product of products) {
            const quantity = quantities.get(product.id)!;
            if (!product.isBundle) {
              adjustments.set(product.id, (adjustments.get(product.id) ?? 0) + quantity);
              continue;
            }

            if (product.bundleItems.length === 0) {
              throw new Error(`Bundle ${product.id} has no components.`);
            }
            soldBundleIds.push(product.id);
            for (const component of product.bundleItems) {
              const deduction = quantity * component.quantityRequired;
              if (!Number.isSafeInteger(deduction)) {
                throw new Error("Bundle component quantity exceeds the supported limit.");
              }
              const total =
                (adjustments.get(component.componentProductId) ?? 0) + deduction;
              if (!Number.isSafeInteger(total)) {
                throw new Error("Bundle component quantity exceeds the supported limit.");
              }
              adjustments.set(component.componentProductId, total);
            }
          }

          for (const [productId, deduction] of adjustments) {
            const result = await tx.product.updateMany({
              where: { id: productId, storeId: order.storeId, stock: { gte: deduction } },
              data: { stock: { decrement: deduction } },
            });
            if (result.count !== 1) throw new InsufficientInventoryError(productId);
          }

          const componentBundleLinks = adjustments.size
            ? await tx.bundleItem.findMany({
                where: {
                  componentProductId: { in: [...adjustments.keys()] },
                  bundleProduct: { storeId: order.storeId, isBundle: true },
                },
                select: { bundleProductId: true },
              })
            : [];
          const affectedBundleIds = [
            ...new Set([
              ...soldBundleIds,
              ...componentBundleLinks.map((item) => item.bundleProductId),
            ]),
          ];
          const bundleStocks = await recalculateBundleStock(
            tx,
            order.storeId,
            affectedBundleIds,
          );

          const marked = await tx.order.updateMany({
            where: {
              id: order.id,
              storeId: order.storeId,
              paymentStatus: "PAID",
              inventorySyncedAt: null,
            },
            data: { inventorySyncedAt: new Date() },
          });
          if (marked.count !== 1) {
            throw new Error("Order inventory was concurrently synchronized.");
          }

          return {
            alreadySynced: false,
            adjustedProducts: adjustments.size,
            bundleStocks: Object.fromEntries(bundleStocks),
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034" &&
        attempt < 2
      ) {
        continue;
      }
      throw error;
    }
  }
  throw new Error("Could not synchronize order inventory after transaction retries.");
}
