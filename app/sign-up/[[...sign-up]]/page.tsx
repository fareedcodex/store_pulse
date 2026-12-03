import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ businessPrompt?: string | string[] }>;
}) {
  const { businessPrompt } = await searchParams;
  const safePrompt =
    typeof businessPrompt === "string" ? businessPrompt.slice(0, 2000) : "";
  const fallbackRedirectUrl = safePrompt
    ? `/onboarding?businessPrompt=${encodeURIComponent(safePrompt)}`
    : "/onboarding";

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Suspense>
        <SignUp fallbackRedirectUrl={fallbackRedirectUrl} />
      </Suspense>
    </div>
  );
}
