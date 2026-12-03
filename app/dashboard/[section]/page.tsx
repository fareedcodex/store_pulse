import Link from "next/link";
import { ArrowRight, Settings2, Sparkles, Undo2 } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { getServerUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";

const SECTIONS = {
  "ai-seo": {
    title: "AI SEO Studio",
    description: "Polish product titles and descriptions to help customers discover your catalog.",
    icon: Sparkles,
    note: "The SEO workspace is being prepared for your catalog.",
  },
  returns: {
    title: "Returns Portal",
    description: "Keep return requests and customer resolutions in one clear place.",
    icon: Undo2,
    note: "Your customer returns portal will be available here.",
  },
  settings: {
    title: "Store Settings",
    description: "Review your store identity, address, and selling preferences.",
    icon: Settings2,
    note: "Store profile editing is coming soon.",
  },
  help: {
    title: "Help & Support",
    description: "Get support as you build and grow your store.",
    icon: Settings2,
    note: "Support resources are coming soon.",
  },
} as const;

export default async function DashboardSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!(section in SECTIONS)) notFound();

  const user = await getServerUser();
  if (!user) redirect("/sign-in");
  const store = await prisma.store.findFirst({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
  });
  if (!store) redirect("/onboarding");

  const page = SECTIONS[section as keyof typeof SECTIONS];
  const Icon = page.icon;
  return (
    <main className="mx-auto max-w-5xl px-5 py-7 sm:px-8 sm:py-9">
      <p className="eyebrow">Store management</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">{page.title}</h1>
      <p className="mt-2 text-sm text-slate-600">{page.description}</p>
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-7 sm:p-9">
        <span className="grid size-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-800">
          <Icon size={21} />
        </span>
        <h2 className="mt-5 text-lg font-semibold text-slate-950">{page.note}</h2>
        <p className="mt-2 max-w-lg text-sm leading-6 text-slate-600">
          Your store <span className="font-medium text-slate-800">{store.name}</span> is connected at{" "}
          <span className="font-medium text-slate-800">{store.subdomain}.localhost:3000</span>.
        </p>
        <Link href="/dashboard" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:text-emerald-950">
          Back to overview <ArrowRight size={15} />
        </Link>
      </section>
    </main>
  );
}
