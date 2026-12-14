import { redirect } from "next/navigation";
import DashboardSidebar from "@/app/dashboard/sidebar";
import { getServerStore, getServerUser } from "@/lib/auth-session";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getServerUser();
  if (!user) redirect("/sign-in");

  const store = await getServerStore(user.id);
  if (!store) redirect("/onboarding");

  return (
    <DashboardSidebar store={store} storeId={store.id} userName={user.name}>
      {children}
    </DashboardSidebar>
  );
}
