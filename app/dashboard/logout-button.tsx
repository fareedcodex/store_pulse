"use client";

import { LogOut } from "lucide-react";
import { useClerk } from "@clerk/nextjs";
import { useState } from "react";

export default function LogoutButton() {
  const [loading, setLoading] = useState(false);
  const { signOut } = useClerk();

  async function logout() {
    setLoading(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Unable to sign out.");
      await signOut({ redirectUrl: "/" });
    } catch {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void logout()}
      disabled={loading}
      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
    >
      <LogOut size={15} /> {loading ? "Signing out…" : "Sign out"}
    </button>
  );
}
