import { NextResponse } from "next/server";
import { getAuthenticatedUser, isSameOriginRequest } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";
import { readJsonObject } from "@/lib/request-json";

export const runtime = "nodejs";

async function getOwnedStoreId(userId: string) {
  const store = await prisma.store.findFirst({
    where: { ownerId: userId },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  return store?.id ?? null;
}

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const storeId = await getOwnedStoreId(user.id);
  if (!storeId) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  const requests = await prisma.returnRequest.findMany({
    where: { storeId },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      order: { select: { orderNumber: true } },
    },
  });
  return NextResponse.json({ requests });
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const body = await readJsonObject(request);
  if (!body.ok) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  const id = body.value.id;
  const status = body.value.status;
  if (
    typeof id !== "string" ||
    !id ||
    (status !== "APPROVED" && status !== "REJECTED")
  ) {
    return NextResponse.json(
      { error: "Provide a return request ID and an APPROVED or REJECTED decision." },
      { status: 400 },
    );
  }

  const storeId = await getOwnedStoreId(user.id);
  if (!storeId) return NextResponse.json({ error: "Store not found." }, { status: 404 });
  const result = await prisma.returnRequest.updateMany({
    where: { id, storeId, status: "PENDING" },
    data: { status },
  });
  if (result.count !== 1) {
    const existing = await prisma.returnRequest.findFirst({
      where: { id, storeId },
      select: { id: true },
    });
    return existing
      ? NextResponse.json({ error: "This return request has already been reviewed." }, { status: 409 })
      : NextResponse.json({ error: "Return request not found." }, { status: 404 });
  }

  return NextResponse.json({ updated: true, status });
}
