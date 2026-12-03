import { hash } from "bcryptjs";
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

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (name.length < 2 || name.length > 80) {
    return NextResponse.json({ error: "Enter a name between 2 and 80 characters." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    return NextResponse.json(
      { error: "Use a password of at least 12 characters (maximum 72 bytes)." },
      { status: 400 },
    );
  }

  try {
    const passwordHash = await hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, passwordHash },
      select: { id: true, name: true, email: true },
    });
    const response = NextResponse.json({ user, next: "/onboarding" }, { status: 201 });
    response.cookies.set(
      SESSION_COOKIE,
      createSessionToken(user.id),
      sessionCookieOptions,
    );
    return response;
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }
    console.error("Unable to create account:", error);
    return NextResponse.json({ error: "Unable to create your account." }, { status: 500 });
  }
}
