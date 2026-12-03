import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import {
  assertAuthConfigured,
  createSessionToken,
  isSameOriginRequest,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";
import { readJsonObject } from "@/lib/request-json";

export const runtime = "nodejs";
const DUMMY_PASSWORD_HASH =
  "$2b$12$7ZtS1eEy9BqhmfgQjBodUusd94ACcUcSU4v6sYKHAJWp5e51/367e";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  try {
    assertAuthConfigured();
  } catch (error) {
    console.error("Authentication is not configured:", error);
    return NextResponse.json({ error: "Authentication is not configured." }, { status: 503 });
  }

  const body = await readJsonObject(request);
  if (!body.ok) {
    return NextResponse.json(
      { error: body.reason === "too-large" ? "Request body is too large." : "Invalid JSON body." },
      { status: body.reason === "too-large" ? 413 : 400 },
    );
  }
  const input = body.value;

  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  if (!email || !password || password.length > 72) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 400 });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    const passwordMatches = user
      ? await compare(password, user.passwordHash)
      : await compare(password, DUMMY_PASSWORD_HASH);
    if (!user || !passwordMatches) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const response = NextResponse.json({ user: { id: user.id }, next: "/dashboard" });
    response.cookies.set(
      SESSION_COOKIE,
      createSessionToken(user.id),
      sessionCookieOptions,
    );
    return response;
  } catch (error) {
    console.error("Unable to sign in:", error);
    return NextResponse.json({ error: "Unable to sign in right now." }, { status: 500 });
  }
}
