import { redirect } from "next/navigation";
import DashboardSidebar from "@/app/dashboard/sidebar";
import { getServerUser } from "@/lib/auth-session";
import { prisma } from "@/lib/prisma";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getServerUser();
  if (!user) redirect("/sign-in");

  const store = await prisma.store.findFirst({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    select: { name: true, subdomain: true, currency: true },
  });
  if (!store) redirect("/onboarding");

  return (
    <DashboardSidebar store={store} userName={user.name}>
      {children}
    </DashboardSidebar>
  );
}
