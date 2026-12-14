import { NextResponse } from "next/server";
import { getAuthenticatedUser, isSameOriginRequest } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type PaymentGateway = "STRIPE" | "FLUTTERWAVE" | "MANUAL";

export async function GET(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const store = await prisma.store.findFirst({
    where: { ownerId: user.id },
    select: {
      id: true,
      name: true,
      subdomain: true,
      currency: true,
      stripeAccountId: true,
      flutterwavePublicKey: true,
    },
  });
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  return NextResponse.json({
    storeName: store.name,
    subdomain: store.subdomain,
    currency: store.currency,
    stripeConnected: !!store.stripeAccountId,
    stripeAccountId: store.stripeAccountId,
    flutterwavePublicKey: store.flutterwavePublicKey,
    defaultGateway: null as PaymentGateway | null,
  });
}