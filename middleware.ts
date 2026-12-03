import { NextRequest, NextResponse } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";

const RESERVED_SUBDOMAINS = new Set(["www"]);

function getSubdomain(hostHeader: string | null): string | null {
  if (!hostHeader) return null;

  let hostname: string;
  try {
    hostname = new URL(`http://${hostHeader}`).hostname.toLowerCase();
  } catch {
    return null;
  }

  if (hostname.endsWith(".localhost")) {
    const label = hostname.slice(0, -".localhost".length);
    return isValidSubdomain(label) ? label : null;
  }

  const configuredDomain = process.env.PLATFORM_DOMAIN?.toLowerCase().replace(/^\.+|\.+$/g, "");
  const rootDomain =
    configuredDomain ||
    (hostname.split(".").length === 3 ? hostname.split(".").slice(1).join(".") : null);
  if (!rootDomain || hostname === rootDomain) return null;

  const suffix = `.${rootDomain}`;
  if (!hostname.endsWith(suffix)) return null;

  const label = hostname.slice(0, -suffix.length);
  return isValidSubdomain(label) ? label : null;
}

function isValidSubdomain(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= 63 &&
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(value) &&
    !RESERVED_SUBDOMAINS.has(value)
  );
}

export default clerkMiddleware((_auth, request: NextRequest) => {
  if (
    request.nextUrl.pathname.startsWith("/api/") ||
    request.nextUrl.pathname.startsWith("/__clerk/")
  ) {
    return NextResponse.next();
  }

  const subdomain = getSubdomain(request.headers.get("host"));
  if (!subdomain) return NextResponse.next();

  const rewriteUrl = request.nextUrl.clone();
  rewriteUrl.pathname =
    request.nextUrl.pathname === "/"
      ? `/store/${subdomain}`
      : `/store/${subdomain}${request.nextUrl.pathname}`;

  return NextResponse.rewrite(rewriteUrl);
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
