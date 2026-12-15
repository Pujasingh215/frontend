"use client";

import { useState } from "react";
import Link from "next/link";
import { API_BASE, getAuthToken } from "@/lib/api";

function BreakdownCard({ title, items, emptyText = "No scan data yet" }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      {!items || items.length === 0 ? (
        <p className="mt-4 text-xs text-slate-500">{emptyText}</p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => (
            <div key={item.name}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="truncate font-medium text-slate-200">
                  {item.name}
                </span>
                <span className="text-slate-400">
                  {item.count}{" "}
                  <span className="text-slate-500">({item.percentage}%)</span>
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-500"
                  style={{ width: `${Math.max(item.percentage, 3)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TimelineChart({ timeline }) {
  const [hovered, setHovered] = useState(null);

  if (!timeline || timeline.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-slate-500">
        No timeline data available.
      </div>
    );
  }

  const maxVal = Math.max(...timeline.map((d) => d.scans), 4);
  const width = 760;
  const height = 220;
  const padX = 28;
  const padY = 20;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const barWidth = Math.max(4, Math.min(22, plotW / timeline.length - 4));

  return (
    <div className="relative">
      {hovered && (
        <div className="mb-2 flex items-center justify-between rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-1.5 text-xs">
          <span className="font-mono text-slate-300">{hovered.date}</span>
          <div className="flex gap-4">
            <span className="text-indigo-300 font-semibold">
              {hovered.scans} scans
            </span>
            <span className="text-cyan-300 font-semibold">
              {hovered.unique} unique
            </span>
          </div>
        </div>
      )}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full overflow-visible"
      >
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padY + plotH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="#1e293b"
                strokeDasharray="3 3"
              />
              <text
                x={padX - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-500 text-[9px]"
              >
                {Math.round(maxVal * t)}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {timeline.map((point, idx) => {
          const step = plotW / timeline.length;
          const x = padX + idx * step + (step - barWidth) / 2;
          const totalH = (point.scans / maxVal) * plotH;
          const uniqueH = (point.unique / maxVal) * plotH;
          return (
            <g
              key={point.date}
              onMouseEnter={() => setHovered(point)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={padY + plotH - totalH}
                width={barWidth}
                height={Math.max(totalH, point.scans > 0 ? 3 : 0)}
                rx={3}
                className="fill-indigo-500/80 transition hover:fill-indigo-400"
              />
              <rect
                x={x}
                y={padY + plotH - uniqueH}
                width={barWidth}
                height={Math.max(uniqueH, point.unique > 0 ? 2 : 0)}
                rx={3}
                className="fill-cyan-400/90"
              />
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
        <span>{timeline[0]?.date}</span>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
            Total Scans
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-cyan-400" />
            Unique Visitors
          </span>
        </div>
        <span>{timeline[timeline.length - 1]?.date}</span>
      </div>
    </div>
  );
}

function HourlyChart({ hourly }) {
  const maxVal = Math.max(...(hourly || []).map((h) => h.scans), 1);
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">
          Peak Scan Hours (24h)
        </h3>
        <span className="text-xs text-slate-500">Local server time</span>
      </div>
      <div className="flex h-36 items-end gap-1">
        {(hourly || []).map((h) => {
          const pct = Math.round((h.scans / maxVal) * 100);
          return (
            <div
              key={h.hour}
              className="group relative flex flex-1 flex-col items-center justify-end h-full"
              title={`${h.hour}:00 — ${h.scans} scans`}
            >
              <div
                className="w-full rounded-t bg-gradient-to-t from-indigo-600 to-cyan-400 transition-all group-hover:brightness-125"
                style={{ height: `${Math.max(pct, h.scans > 0 ? 8 : 3)}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-slate-500">
        <span>00:00</span>
        <span>06:00</span>
        <span>12:00</span>
        <span>18:00</span>
        <span>23:00</span>
      </div>
    </div>
  );
}

export default function AnalyticsView({
  data,
  days,
  onDaysChange,
  qrId = "",
  headerSlot = null,
}) {
  const [exporting, setExporting] = useState(false);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const token = getAuthToken();
      const params = new URLSearchParams({ days });
      if (qrId) params.set("qrId", qrId);
      const res = await fetch(`${API_BASE}/analytics/export?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `pulseqr-analytics-${days}d.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
    } finally {
      setExporting(false);
    }
  };

  const summary = data?.summary || {};
  const uniqueRate =
    summary.scansInPeriod > 0
      ? Math.round((summary.uniqueInPeriod / summary.scansInPeriod) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {headerSlot}
        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <div className="flex rounded-xl border border-slate-800 bg-slate-900 p-1">
            {[
              { value: "7", label: "7D" },
              { value: "14", label: "14D" },
              { value: "30", label: "30D" },
              { value: "90", label: "90D" },
              { value: "all", label: "All" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onDaysChange(opt.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  days === opt.value
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-600 hover:text-white disabled:opacity-50 cursor-pointer"
          >
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Scans ({days === "all" ? "All Time" : `Last ${days}d`})
          </p>
          <p className="mt-2 text-3xl font-bold text-white">
            {(summary.scansInPeriod || 0).toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {(summary.totalScans || 0).toLocaleString()} lifetime total
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Unique Visitors
          </p>
          <p className="mt-2 text-3xl font-bold text-cyan-400">
            {(summary.uniqueInPeriod || 0).toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {uniqueRate}% unique scan ratio
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Avg Scans / Day
          </p>
          <p className="mt-2 text-3xl font-bold text-indigo-400">
            {summary.avgScansPerDay ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across selected window
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {qrId ? "Top Device" : "Active QR Codes"}
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-400">
            {qrId
              ? data?.devices?.[0]?.name || "—"
              : `${summary.activeQRs ?? 0} / ${summary.totalQRs ?? 0}`}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {qrId
              ? `${data?.devices?.[0]?.percentage || 0}% of scans`
              : "Active dynamic endpoints"}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 lg:col-span-8">
          <h3 className="mb-3 text-sm font-semibold text-white">
            Scans Over Time
          </h3>
          <TimelineChart timeline={data?.timeline} />
        </div>
        <div className="lg:col-span-4">
          <HourlyChart hourly={data?.hourlyDistribution} />
        </div>
      </div>

      {/* Breakdowns Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <BreakdownCard title="Devices" items={data?.devices} />
        <BreakdownCard title="Operating Systems" items={data?.operatingSystems} />
        <BreakdownCard title="Browsers" items={data?.browsers} />
        <BreakdownCard title="Referrers" items={data?.referrers} />
        <BreakdownCard title="Languages" items={data?.languages} />

        {/* Locations Card */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-semibold text-white">Top Locations</h3>
          {!data?.locations || data.locations.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No location data yet</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {data.locations.map((loc, idx) => (
                <div
                  key={`${loc.country}-${loc.city}-${idx}`}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="truncate text-slate-200">
                    {loc.city !== "Unknown" ? `${loc.city}, ` : ""}
                    {loc.country}
                  </span>
                  <span className="font-mono text-slate-400">
                    {loc.count} ({loc.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top QRs (Global only) */}
      {data?.topQRs && data.topQRs.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="mb-4 text-sm font-semibold text-white">
            Top Performing QR Codes
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2.5 font-medium">Title</th>
                  <th className="pb-2.5 font-medium">Short Code</th>
                  <th className="pb-2.5 font-medium">Destination</th>
                  <th className="pb-2.5 font-medium text-right">Scans</th>
                  <th className="pb-2.5 font-medium text-right">Unique</th>
                  <th className="pb-2.5 font-medium text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.topQRs.map((qr) => (
                  <tr key={qr._id} className="hover:bg-slate-800/30">
                    <td className="py-3 font-medium text-white">{qr.title}</td>
                    <td className="py-3 font-mono text-indigo-400">
                      /{qr.shortCode}
                    </td>
                    <td className="max-w-xs truncate py-3 text-slate-400">
                      {qr.destinationUrl}
                    </td>
                    <td className="py-3 text-right font-semibold text-white">
                      {qr.totalScans}
                    </td>
                    <td className="py-3 text-right font-semibold text-cyan-400">
                      {qr.uniqueScans}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href={`/analytics/${qr._id}`}
                        className="text-indigo-400 hover:underline"
                      >
                        Inspect &rarr;
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent Scan Log */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <h3 className="mb-4 text-sm font-semibold text-white">
          Recent Scan Activity
        </h3>
        {!data?.recentScans || data.recentScans.length === 0 ? (
          <p className="text-xs text-slate-500">
            No scans recorded in this period yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2.5 font-medium">Time</th>
                  {!qrId && <th className="pb-2.5 font-medium">QR Code</th>}
                  <th className="pb-2.5 font-medium">Device</th>
                  <th className="pb-2.5 font-medium">OS / Browser</th>
                  <th className="pb-2.5 font-medium">Location</th>
                  <th className="pb-2.5 font-medium">Referrer</th>
                  <th className="pb-2.5 font-medium">Visitor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.recentScans.map((ev) => (
                  <tr key={ev._id} className="hover:bg-slate-800/30">
                    <td className="whitespace-nowrap py-2.5 text-slate-300">
                      {new Date(ev.scannedAt).toLocaleString()}
                    </td>
                    {!qrId && (
                      <td className="py-2.5 font-medium text-white">
                        {ev.qrTitle || ev.shortCode}
                      </td>
                    )}
                    <td className="py-2.5 text-slate-300">{ev.deviceType}</td>
                    <td className="py-2.5 text-slate-400">
                      {ev.os} &middot; {ev.browser}
                    </td>
                    <td className="py-2.5 text-slate-300">
                      {ev.city !== "Unknown" ? `${ev.city}, ` : ""}
                      {ev.country}
                    </td>
                    <td className="py-2.5 text-slate-400">{ev.referrer}</td>
                    <td className="py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          ev.isUnique
                            ? "bg-cyan-500/15 text-cyan-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {ev.isUnique ? "Unique" : "Repeat"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
