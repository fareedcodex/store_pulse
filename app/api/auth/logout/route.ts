import { NextResponse } from "next/server";
import {
  isSameOriginRequest,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/auth-session";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const response = NextResponse.json({ loggedOut: true });
  response.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  return response;
}
