import { NextResponse } from "next/server";
import { getAuthenticatedUser, isSameOriginRequest } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const body = await request.json();
  const { publicKey } = body;

  if (typeof publicKey !== "string" || publicKey.trim().length === 0) {
    return NextResponse.json({ error: "Flutterwave public key is required." }, { status: 400 });
  }

  const store = await prisma.store.findFirst({
    where: { ownerId: user.id },
    select: { id: true },
  });
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  await prisma.store.update({
    where: { id: store.id },
    data: { flutterwavePublicKey: publicKey.trim() },
  });

  return NextResponse.json({ ok: true });
}