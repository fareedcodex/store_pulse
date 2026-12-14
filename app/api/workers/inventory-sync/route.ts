import { Receiver, SignatureError } from "@upstash/qstash";
import { NextResponse } from "next/server";
import { syncBundleInventoryForOrder } from "@/lib/inventory-sync";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 8_192;

async function readBoundedBody(request: Request): Promise<string | null> {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return null;
  }

  const reader = request.body?.getReader();
  if (!reader) return "";

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function getWebhookUrl(): string | null {
  const configuredUrl = process.env.QSTASH_INVENTORY_SYNC_URL;
  if (!configuredUrl) return null;

  try {
    const url = new URL(configuredUrl);
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const signature = request.headers.get("upstash-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing QStash signature." }, { status: 401 });
  }

  const currentSigningKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
  const nextSigningKey = process.env.QSTASH_NEXT_SIGNING_KEY;
  const webhookUrl = getWebhookUrl();
  const devMode =
    process.env.NODE_ENV !== "production" &&
    (process.env.QSTASH_DEV === "true" || process.env.QSTASH_DEV === "1");
  if ((!currentSigningKey || !nextSigningKey) && !devMode) {
    return NextResponse.json(
      { error: "QStash signing keys are not configured." },
      { status: 503 },
    );
  }
  if (!webhookUrl) {
    return NextResponse.json(
      { error: "QStash inventory-sync URL is not configured correctly." },
      { status: 503 },
    );
  }

  const body = await readBoundedBody(request);
  if (body === null) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413 });
  }

  const receiver = new Receiver({
    currentSigningKey,
    nextSigningKey,
    devMode: process.env.NODE_ENV === "production" ? false : undefined,
  });
  try {
    await receiver.verify({
      signature,
      body,
      url: webhookUrl,
      upstashRegion: request.headers.get("upstash-region") ?? undefined,
    });
  } catch (error) {
    if (error instanceof SignatureError) {
      return NextResponse.json({ error: "Invalid QStash signature." }, { status: 401 });
    }
    console.error("Unable to verify QStash inventory-sync signature:", error);
    return NextResponse.json(
      { error: "Unable to verify QStash signature." },
      { status: 503 },
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }
  if (
    typeof payload !== "object" ||
    payload === null ||
    Array.isArray(payload) ||
    !("orderId" in payload) ||
    typeof payload.orderId !== "string" ||
    payload.orderId.length < 1 ||
    payload.orderId.length > 128
  ) {
    return NextResponse.json(
      { error: "Payload must contain a valid orderId." },
      { status: 400 },
    );
  }

  try {
    const result = await syncBundleInventoryForOrder(payload.orderId);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("QStash inventory-sync job failed:", {
      orderId: payload.orderId,
      error,
    });
    return NextResponse.json(
      { error: "Inventory synchronization failed." },
      { status: 500 },
    );
  }
}
