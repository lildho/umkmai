"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { useAuth } from "@/components/auth-provider";
import { LoadingState } from "@/components/ui/feedback";

/**
 * Entry point. Sends each role to its own landing screen: the owner to the
 * dashboard, the cashier to the till, since a cashier has no dashboard access.
 */
export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    router.replace(user.role === "owner" ? "/dashboard" : "/pos");
  }, [user, loading, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-8">
      <LoadingState label="Menyiapkan halaman..." />
    </div>
  );
}
