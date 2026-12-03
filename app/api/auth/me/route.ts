import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth-session";

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    return NextResponse.json({ user });
  } catch (error) {
    console.error("Unable to load the authenticated account:", error);
    return NextResponse.json(
      { error: "Account setup is unavailable because the database is not connected." },
      { status: 503 },
    );
  }
}
