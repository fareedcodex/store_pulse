import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";
import { readJsonObject } from "@/lib/request-json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 2_048;
const METRICS = new Set(["TTFB", "FCP", "LCP", "INP", "CLS"]);
const RATINGS = new Set(["good", "needs-improvement", "poor"]);
const ROUTES = new Set(["storefront", "dashboard", "marketing", "other"]);
const CLIENT_SAMPLE_WEIGHT = 10;

function isValidStoreId(value: unknown): value is string {
  return typeof value === "string" && value.length >= 1 && value.length <= 64 &&
    /^[a-zA-Z0-9_-]+$/.test(value);
}

function getMaximumValue(name: string): number {
  return name === "CLS" ? 10 : 120_000;
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  let validOrigin = false;
  if (origin && host) {
    try {
      validOrigin = new URL(origin).host.toLowerCase() === host.toLowerCase();
    } catch {
      validOrigin = false;
    }
  }
  if (!validOrigin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const body = await readJsonObject(request, MAX_BODY_BYTES);
  if (!body.ok) {
    return NextResponse.json(
      { error: body.reason === "too-large" ? "Request body is too large." : "Invalid JSON body." },
      { status: body.reason === "too-large" ? 413 : 400 },
    );
  }

  const { name, rating, route, storeId, value } = body.value;
  if (
    typeof name !== "string" ||
    !METRICS.has(name) ||
    typeof rating !== "string" ||
    !RATINGS.has(rating) ||
    typeof route !== "string" ||
    !ROUTES.has(route) ||
    !isValidStoreId(storeId) ||
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > getMaximumValue(name)
  ) {
    return NextResponse.json({ error: "Invalid performance metric." }, { status: 400 });
  }

  try {
    const { env } = await getCloudflareContext({ async: true });
    env.BOOSTER_ANALYTICS.writeDataPoint({
      blobs: [name, rating, route, storeId],
      doubles: [value, CLIENT_SAMPLE_WEIGHT],
      indexes: [storeId],
    });
  } catch (error) {
    console.error("Unable to write performance metric to Cloudflare Analytics Engine:", error);
    return NextResponse.json(
      { error: "Performance analytics are not available in this runtime." },
      { status: 503 },
    );
  }

  return new Response(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const store = await prisma.store.findFirst({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_ANALYTICS_API_TOKEN;
  if (!accountId || !apiToken) {
    return NextResponse.json(
      { error: "Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_ANALYTICS_API_TOKEN to load performance metrics." },
      { status: 503 },
    );
  }

  const query = `
    SELECT
      blob1 AS metric,
      blob3 AS route,
      quantileExactWeighted(0.75)(double1, _sample_interval * double2) AS p75,
      SUM(_sample_interval * double2) AS samples
    FROM storepulse_performance
    WHERE timestamp > NOW() - INTERVAL '7' DAY
      AND blob4 = '${store.id.replace(/'/g, "''")}'
    GROUP BY metric, route
    ORDER BY metric, route
    LIMIT 100
  `;

  let response: Response;
  try {
    response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/analytics_engine/sql`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "text/plain",
        },
        body: query,
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );
  } catch (error) {
    console.error("Unable to query Booster performance metrics:", error);
    return NextResponse.json({ error: "Unable to reach Cloudflare Analytics Engine." }, { status: 502 });
  }

  if (!response.ok) {
    console.error("Cloudflare Analytics Engine query failed:", response.status);
    return NextResponse.json({ error: "Cloudflare Analytics Engine could not return metrics." }, { status: 502 });
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    return NextResponse.json({ error: "Cloudflare Analytics Engine returned invalid data." }, { status: 502 });
  }
  if (
    typeof result !== "object" ||
    result === null ||
    !("data" in result) ||
    !Array.isArray(result.data)
  ) {
    return NextResponse.json({ error: "Cloudflare Analytics Engine returned an unexpected response." }, { status: 502 });
  }

  return NextResponse.json(
    { metrics: result.data },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
