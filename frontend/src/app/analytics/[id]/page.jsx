"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import QRCode from "react-qr-code";
import AuthGuard from "@/components/AuthGuard";
import AnalyticsView from "@/components/AnalyticsView";
import { apiFetch, getShortUrl } from "@/lib/api";

export default function QrAnalyticsDetailPage() {
  const { id } = useParams();
  const [days, setDays] = useState("30");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    try {
      const res = await apiFetch(`/analytics/qr/${id}?days=${days}`);
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [id, days]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    apiFetch(`/analytics/qr/${id}?days=${days}`)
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
  }, [id, days]);

  const handleDaysChange = (nextDays) => {
    setLoading(true);
    setDays(nextDays);
  };

  const handleSimulate = async () => {
    setSimulating(true);
    try {
      await apiFetch(`/analytics/simulate/${id}`, { method: "POST" });
      await loadDetail();
    } catch (err) {
      console.error(err);
    } finally {
      setSimulating(false);
    }
  };

  const qr = data?.qr;

  return (
    <AuthGuard>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {loading && !data ? (
          <div className="space-y-4">
            <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-800/70" />
            <div className="h-64 animate-pulse rounded-2xl bg-slate-800/50" />
          </div>
        ) : !qr ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center">
            <p className="text-lg font-semibold text-white">QR code not found</p>
            <Link
              href="/dashboard"
              className="mt-4 inline-block text-sm text-indigo-400 hover:underline"
            >
              &larr; Back to My QR Codes
            </Link>
          </div>
        ) : (
          <AnalyticsView
            data={data}
            days={days}
            onDaysChange={handleDaysChange}
            qrId={qr._id}
            headerSlot={
              <div className="flex flex-wrap items-center gap-4">
                <div
                  className="rounded-xl border border-slate-700 p-2"
                  style={{
                    backgroundColor: qr.customization?.bgColor || "#ffffff",
                  }}
                >
                  <QRCode
                    value={getShortUrl(qr.shortCode)}
                    size={56}
                    fgColor={qr.customization?.fgColor || "#0f172a"}
                    bgColor={qr.customization?.bgColor || "#ffffff"}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <Link
                      href="/dashboard"
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      &larr; My QRs
                    </Link>
                    <span className="text-slate-600">/</span>
                    <span className="font-mono text-xs text-indigo-400">
                      /{qr.shortCode}
                    </span>
                  </div>
                  <h1 className="mt-0.5 text-2xl font-bold text-white">
                    {qr.title}
                  </h1>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="truncate max-w-md">
                      Target: {qr.destinationUrl}
                    </span>
                    <a
                      href={getShortUrl(qr.shortCode)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-400 hover:underline"
                    >
                      Test Live Scan &#8599;
                    </a>
                    <button
                      type="button"
                      onClick={handleSimulate}
                      disabled={simulating}
                      className="rounded-md border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/20 disabled:opacity-50 cursor-pointer"
                    >
                      {simulating ? "Simulating..." : "+ Simulate 20 Scans"}
                    </button>
                  </div>
                </div>
              </div>
            }
          />
        )}
      </div>
    </AuthGuard>
  );
}
