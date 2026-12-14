import { createHmac, timingSafeEqual } from "node:crypto";
import { randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
import { cookies } from "next/headers";
import { cache } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "storepulse_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

type SessionClaims = {
  sub: string;
  exp: number;
};

function getSessionSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 characters.");
  }
  return secret;
}

export function assertAuthConfigured(): void {
  getSessionSecret();
}

function sign(value: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(value)
    .digest("base64url");
}

export function createSessionToken(userId: string): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString(
    "base64url",
  );
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    } satisfies SessionClaims),
  ).toString("base64url");
  const content = `${header}.${payload}`;
  return `${content}.${sign(content)}`;
}

function verifySessionToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((part) => !part)) return null;

  try {
    const [headerPart, payloadPart, signature] = parts;
    const header = JSON.parse(
      Buffer.from(headerPart, "base64url").toString("utf8"),
    ) as { alg?: string; typ?: string };
    const claims = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8"),
    ) as Partial<SessionClaims>;
    const expected = Buffer.from(sign(`${headerPart}.${payloadPart}`));
    const supplied = Buffer.from(signature);

    if (
      header.alg !== "HS256" ||
      header.typ !== "JWT" ||
      supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected) ||
      typeof claims.sub !== "string" ||
      typeof claims.exp !== "number" ||
      claims.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return claims.sub;
  } catch {
    return null;
  }
}

function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0 || part.slice(0, separator).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

const userSelect = { id: true, email: true, name: true } as const;

async function getOrCreateClerkUser(userId: string) {
  const linkedUser = await prisma.user.findUnique({
    where: { clerkUserId: userId },
    select: userSelect,
  });
  if (linkedUser) return linkedUser;

  const clerkUser = await currentUser();
  if (!clerkUser || clerkUser.id !== userId) return null;

  const primaryEmail = clerkUser.emailAddresses.find(
    (email) => email.id === clerkUser.primaryEmailAddressId,
  );
  const email = primaryEmail?.emailAddress.trim().toLowerCase() ?? null;
  if (!email) return null;
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true, clerkUserId: true },
  });

  if (existingUser) {
    if (existingUser.clerkUserId && existingUser.clerkUserId !== userId) return null;
    if (existingUser.clerkUserId === userId) {
      return prisma.user.findUnique({
        where: { id: existingUser.id },
        select: userSelect,
      });
    }

    const linked = await prisma.user.updateMany({
      where: { id: existingUser.id, clerkUserId: null },
      data: { clerkUserId: userId },
    });
    if (linked.count === 1) {
      return prisma.user.findUnique({
        where: { id: existingUser.id },
        select: userSelect,
      });
    }
    return prisma.user.findUnique({
      where: { clerkUserId: userId },
      select: userSelect,
    });
  }

  const name =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ").trim() ||
    clerkUser.username ||
    email.split("@")[0];
  const passwordHash = await hash(randomBytes(32).toString("hex"), 12);

  try {
    return await prisma.user.create({
      data: { email, name, passwordHash, clerkUserId: userId },
      select: userSelect,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      const createdByConcurrentRequest = await prisma.user.findUnique({
        where: { clerkUserId: userId },
        select: userSelect,
      });
      if (createdByConcurrentRequest) return createdByConcurrentRequest;

      const conflictingUser = await prisma.user.findUnique({
        where: { email },
        select: { id: true, clerkUserId: true },
      });
      if (!conflictingUser || conflictingUser.clerkUserId) return null;

      await prisma.user.updateMany({
        where: { id: conflictingUser.id, clerkUserId: null },
        data: { clerkUserId: userId },
      });
      return prisma.user.findUnique({
        where: { clerkUserId: userId },
        select: userSelect,
      });
    }
    throw error;
  }
}

const getCurrentApplicationUser = cache(async () => {
  const { userId } = await auth();
  if (!userId) return null;
  return getOrCreateClerkUser(userId);
});

export async function getAuthenticatedUser(request: Request) {
  const clerkUser = await getCurrentApplicationUser();
  if (clerkUser) return clerkUser;

  const token = readCookie(request.headers.get("cookie"), SESSION_COOKIE);
  if (!token) return null;
  const userId = verifySessionToken(token);
  if (!userId) return null;
  return prisma.user.findUnique({
    where: { id: userId },
    select: userSelect,
  });
}

export const getServerUser = cache(async () => {
  const clerkUser = await getCurrentApplicationUser();
  if (clerkUser) return clerkUser;

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const userId = verifySessionToken(token);
  if (!userId) return null;
  return prisma.user.findUnique({
    where: { id: userId },
    select: userSelect,
  });
});

export const getServerStore = cache(async (ownerId: string) =>
  prisma.store.findFirst({
    where: { ownerId },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, subdomain: true, currency: true },
  }),
);

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_TTL_SECONDS,
};

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}
