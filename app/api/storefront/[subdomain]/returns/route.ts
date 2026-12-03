import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readJsonObject } from "@/lib/request-json";
import { isValidSubdomain } from "@/lib/store-validation";
import { isSameOriginRequest } from "@/lib/auth-session";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ subdomain: string }> },
) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const { subdomain } = await params;
  const normalizedSubdomain = subdomain.toLowerCase();
  if (!isValidSubdomain(normalizedSubdomain)) {
    return NextResponse.json({ error: "Store not found." }, { status: 404 });
  }

  const body = await readJsonObject(request, 8_192);
  if (!body.ok) {
    return NextResponse.json(
      { error: body.reason === "too-large" ? "Request is too large." : "Invalid request body." },
      { status: body.reason === "too-large" ? 413 : 400 },
    );
  }

  const orderNumber =
    typeof body.value.orderNumber === "string"
      ? body.value.orderNumber.trim()
      : "";
  const customerEmail =
    typeof body.value.customerEmail === "string"
      ? body.value.customerEmail.trim().toLowerCase()
      : "";
  const reason = typeof body.value.reason === "string" ? body.value.reason.trim() : "";
  const resolutionType = body.value.resolutionType;

  if (
    orderNumber.length < 1 ||
    orderNumber.length > 100 ||
    customerEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) ||
    reason.length < 5 ||
    reason.length > 2000 ||
    (resolutionType !== "EXCHANGE" &&
      resolutionType !== "STORE_CREDIT" &&
      resolutionType !== "REFUND")
  ) {
    return NextResponse.json(
      { error: "Provide a valid order number, checkout email, reason, and resolution." },
      { status: 400 },
    );
  }

  const store = await prisma.store.findUnique({
    where: { subdomain: normalizedSubdomain },
    select: { id: true },
  });
  if (!store) {
    return NextResponse.json({ error: "Store not found." }, { status: 404 });
  }

  const order = await prisma.order.findFirst({
    where: {
      storeId: store.id,
      orderNumber,
      customerEmail: { equals: customerEmail, mode: "insensitive" },
    },
    select: { id: true },
  });
  if (!order) {
    return NextResponse.json(
      { error: "We couldn’t find an order matching those details." },
      { status: 404 },
    );
  }

  const pendingRequest = await prisma.returnRequest.findFirst({
    where: { storeId: store.id, orderId: order.id, status: "PENDING" },
    select: { id: true },
  });
  if (pendingRequest) {
    return NextResponse.json(
      { error: "A request for this order is already being reviewed." },
      { status: 409 },
    );
  }

  const returnRequest = await prisma.returnRequest.create({
    data: {
      storeId: store.id,
      orderId: order.id,
      customerEmail,
      reason,
      resolutionType,
    },
    select: { id: true, status: true, createdAt: true },
  });

  return NextResponse.json({ returnRequest }, { status: 201 });
}
