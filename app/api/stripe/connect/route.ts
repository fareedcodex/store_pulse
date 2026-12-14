import { NextResponse } from "next/server";
import { getAuthenticatedUser, isSameOriginRequest } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const maxDuration = 60;

function getStripeConnectUrl(redirectUri: string): string {
  const clientId = process.env.STRIPE_CONNECT_CLIENT_ID;
  if (!clientId) {
    throw new Error("STRIPE_CONNECT_CLIENT_ID is not configured.");
  }
  const params = new URLSearchParams({
    client_id: clientId,
    scope: "read_write",
    redirect_uri: redirectUri,
    response_type: "code",
  });
  return `https://connect.stripe.com/oauth/authorize?${params.toString()}`;
}

export async function GET(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const store = await prisma.store.findFirst({
    where: { ownerId: user.id },
    select: { id: true, stripeAccountId: true },
  });
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  const origin = new URL(request.url).origin;
  const redirectUri = `${origin}/api/stripe/callback`;

  if (store.stripeAccountId) {
    return NextResponse.json({
      connected: true,
      stripeAccountId: store.stripeAccountId,
      connectUrl: getStripeConnectUrl(redirectUri),
    });
  }

  return NextResponse.json({
    connected: false,
    connectUrl: getStripeConnectUrl(redirectUri),
  });
}