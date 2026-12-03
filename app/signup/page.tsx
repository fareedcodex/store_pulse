import { redirect } from "next/navigation";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ businessPrompt?: string | string[] }>;
}) {
  const { businessPrompt } = await searchParams;
  const query =
    typeof businessPrompt === "string"
      ? `?businessPrompt=${encodeURIComponent(businessPrompt.slice(0, 2000))}`
      : "";
  redirect(`/sign-up${query}`);
}
