import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";
import { isValidSubdomain } from "@/lib/store-validation";

export async function GET(request: Request) {
  const subdomain = new URL(request.url).searchParams.get("subdomain")?.toLowerCase() ?? "";
  if (!isValidSubdomain(subdomain)) {
    return NextResponse.json({ available: false, error: "Choose a valid subdomain." });
  }

  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    const store = await prisma.store.findUnique({
      where: { subdomain },
      select: { id: true },
    });
    return NextResponse.json({ available: store === null });
  } catch (error) {
    console.error("Unable to check store address availability:", error);
    return NextResponse.json(
      { error: "Store database is unavailable. Configure DATABASE_URL and try again." },
      { status: 503 },
    );
  }
}
