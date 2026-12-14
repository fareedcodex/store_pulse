import { NextResponse } from "next/server";
import { getAuthenticatedUser, isSameOriginRequest } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";
import Stripe from "stripe";

export const runtime = "nodejs";
export const maxDuration = 60;

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-12-18.acacia",
});

export async function GET(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  if (error) {
    return NextResponse.redirect(
      `${new URL(request.url).origin}/dashboard/settings?stripeError=${encodeURIComponent(errorDescription || error)}`,
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${new URL(request.url).origin}/dashboard/settings?stripeError=Missing authorization code.`,
    );
  }

  const store = await prisma.store.findFirst({
    where: { ownerId: user.id },
    select: { id: true, stripeAccountId: true },
  });
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  try {
    const tokenResponse = await stripe.oauth.token({
      grant_type: "authorization_code",
      code,
    });

    if (!tokenResponse.stripe_user_id) {
      return NextResponse.redirect(
        `${new URL(request.url).origin}/dashboard/settings?stripeError=No Stripe account ID returned.`,
      );
    }

    await prisma.store.update({
      where: { id: store.id },
      data: { stripeAccountId: tokenResponse.stripe_user_id },
    });

    return NextResponse.redirect(
      `${new URL(request.url).origin}/dashboard/settings?stripeConnected=true`,
    );
  } catch (error) {
    console.error("Stripe OAuth token exchange failed:", error);
    return NextResponse.redirect(
      `${new URL(request.url).origin}/dashboard/settings?stripeError=Failed to connect Stripe account.`,
    );
  }
}