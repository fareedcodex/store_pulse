import { NextResponse } from "next/server";
import { getAuthenticatedUser, isSameOriginRequest } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type PaymentGateway = "STRIPE" | "FLUTTERWAVE" | "MANUAL";

const VALID_GATEWAYS: PaymentGateway[] = ["STRIPE", "FLUTTERWAVE", "MANUAL"];

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const body = await request.json();
  const { gateway } = body;

  if (!VALID_GATEWAYS.includes(gateway as PaymentGateway)) {
    return NextResponse.json({ error: "Invalid payment gateway." }, { status: 400 });
  }

  const store = await prisma.store.findFirst({
    where: { ownerId: user.id },
    select: {
      id: true,
      stripeAccountId: true,
      flutterwavePublicKey: true,
    },
  });
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  if (gateway === "STRIPE" && !store.stripeAccountId) {
    return NextResponse.json({ error: "Stripe account not connected." }, { status: 400 });
  }
  if (gateway === "FLUTTERWAVE" && !store.flutterwavePublicKey) {
    return NextResponse.json({ error: "Flutterwave public key not set." }, { status: 400 });
  }

  // Note: defaultGateway is not stored on the Store model yet.
  // This endpoint validates the gateway is available and returns success.
  // The selected gateway can be stored on the Order model at checkout time.
  return NextResponse.json({ ok: true, gateway });
}