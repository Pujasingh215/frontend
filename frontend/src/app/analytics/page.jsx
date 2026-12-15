"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AuthGuard from "@/components/AuthGuard";
import AnalyticsView from "@/components/AnalyticsView";
import { apiFetch } from "@/lib/api";

export default function GlobalAnalyticsPage() {
  const [days, setDays] = useState("30");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch(`/analytics/overview?days=${days}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        console.error(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days]);

  const handleDaysChange = (nextDays) => {
    setLoading(true);
    setDays(nextDays);
  };

  return (
    <AuthGuard>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {loading && !data ? (
          <div className="space-y-4">
            <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-800/70" />
            <div className="grid gap-4 sm:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-2xl bg-slate-800/50"
                />
              ))}
            </div>
          </div>
        ) : (
          <AnalyticsView
            data={data}
            days={days}
            onDaysChange={handleDaysChange}
            headerSlot={
              <div>
                <h1 className="text-2xl font-bold text-white sm:text-3xl">
                  Complete Analytics Overview
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Real-time scan telemetry across all your dynamic QR codes.{" "}
                  <Link
                    href="/dashboard"
                    className="text-indigo-400 hover:underline"
                  >
                    Manage QRs &rarr;
                  </Link>
                </p>
              </div>
            }
          />
        )}
      </div>
    </AuthGuard>
  );
}
