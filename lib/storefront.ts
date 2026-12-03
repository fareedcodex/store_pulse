import { cache } from "react";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export const getStorefrontStore = cache(async (subdomain: string) =>
  prisma.store.findUnique({
    where: { subdomain },
    select: {
      id: true,
      name: true,
      subdomain: true,
      tagline: true,
      currency: true,
      primaryColor: true,
      stickyCartEnabled: true,
    },
  }),
);

export function getProductImages(imagesJson: unknown): string[] {
  if (!Array.isArray(imagesJson)) return [];
  return imagesJson.filter(
    (image): image is string =>
      typeof image === "string" && /^https?:\/\//i.test(image),
  );
}

export function getStorePrimaryColor(value: string): string {
  return /^#[\da-f]{6}$/i.test(value) ? value : "#047857";
}

export async function getStorefrontRouteBase(subdomain: string): Promise<string> {
  const host = (await headers()).get("host");
  if (!host) return `/store/${subdomain}`;

  try {
    const hostname = new URL(`http://${host}`).hostname.toLowerCase();
    if (hostname === `${subdomain}.localhost`) return "";
    const labels = hostname.split(".");
    if (labels.length >= 3 && labels[0] === subdomain) return "";
  } catch {
    return `/store/${subdomain}`;
  }

  return `/store/${subdomain}`;
}
