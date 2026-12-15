"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function AuthGuard({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-4">
          <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-800/70" />
          <div className="grid gap-6 md:grid-cols-3">
            <div className="h-36 animate-pulse rounded-2xl bg-slate-800/50" />
            <div className="h-36 animate-pulse rounded-2xl bg-slate-800/50" />
            <div className="h-36 animate-pulse rounded-2xl bg-slate-800/50" />
          </div>
        </div>
      </div>
    );
  }

  return children;
}
