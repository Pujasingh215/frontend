"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "react-qr-code";
import AuthGuard from "@/components/AuthGuard";
import {
  apiFetch,
  downloadPngFromSvg,
  downloadSvgElement,
  getShortUrl,
} from "@/lib/api";

export default function DashboardPage() {
  const [qrs, setQrs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [copiedId, setCopiedId] = useState(null);

  const [editingQr, setEditingQr] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const fetchQrs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (categoryFilter !== "all") params.set("category", categoryFilter);
      const data = await apiFetch(`/qr?${params.toString()}`);
      setQrs(data.qrs || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchQrs, 200);
    return () => clearTimeout(timer);
  }, [fetchQrs]);

  const handleToggle = async (qr) => {
    try {
      const data = await apiFetch(`/qr/${qr._id}/toggle`, { method: "PATCH" });
      setQrs((prev) => prev.map((q) => (q._id === qr._id ? data.qr : q)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (qr) => {
    if (!confirm(`Delete "${qr.title}" and all its scan analytics?`)) return;
    try {
      await apiFetch(`/qr/${qr._id}`, { method: "DELETE" });
      setQrs((prev) => prev.filter((q) => q._id !== qr._id));
    } catch (err) {
      console.error(err);
    }
  };

  const openEditModal = (qr) => {
    setEditingQr(qr);
    setEditTitle(qr.title);
    setEditUrl(qr.destinationUrl);
    setEditError("");
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingQr) return;
    setEditSaving(true);
    setEditError("");
    try {
      const data = await apiFetch(`/qr/${editingQr._id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: editTitle,
          destinationUrl: editUrl,
        }),
      });
      setQrs((prev) =>
        prev.map((q) => (q._id === editingQr._id ? data.qr : q))
      );
      setEditingQr(null);
    } catch (err) {
      setEditError(err.message || "Failed to update QR code");
    } finally {
      setEditSaving(false);
    }
  };

  const handleCopy = async (qr) => {
    await navigator.clipboard.writeText(getShortUrl(qr.shortCode));
    setCopiedId(qr._id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const totalScans = qrs.reduce((s, q) => s + (q.totalScans || 0), 0);
  const uniqueScans = qrs.reduce((s, q) => s + (q.uniqueScans || 0), 0);
  const activeCount = qrs.filter((q) => q.isActive).length;

  return (
    <AuthGuard>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              My Dynamic QR Codes
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Update destination URLs anytime, pause campaigns, or inspect
              analytics.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/analytics"
              className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600"
            >
              Global Analytics
            </Link>
            <Link
              href="/qr-generator"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
            >
              + New Dynamic QR
            </Link>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Total QR Codes
            </p>
            <p className="mt-1 text-2xl font-bold text-white">{qrs.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Active QRs
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-400">
              {activeCount}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Total Scans
            </p>
            <p className="mt-1 text-2xl font-bold text-indigo-400">
              {totalScans.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Unique Visitors
            </p>
            <p className="mt-1 text-2xl font-bold text-cyan-400">
              {uniqueScans.toLocaleString()}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, slug, URL, or tag..."
            className="min-w-[220px] flex-1 rounded-xl border border-slate-700/80 bg-slate-950/70 px-4 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500"
          >
            <option value="all">All Categories</option>
            <option value="url">Website / URL</option>
            <option value="campaign">Campaign</option>
            <option value="menu">Menu</option>
            <option value="product">Product</option>
            <option value="event">Event</option>
            <option value="social">Social</option>
            <option value="other">Other</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
          </select>
        </div>

        {/* QR Cards */}
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-44 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/40"
              />
            ))}
          </div>
        ) : qrs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-12 text-center">
            <p className="text-lg font-semibold text-white">
              No dynamic QR codes yet
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Create your first dynamic QR code to start tracking scans in real
              time.
            </p>
            <Link
              href="/qr-generator"
              className="mt-5 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Create QR Code
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {qrs.map((qr) => {
              const shortUrl = getShortUrl(qr.shortCode);
              const fg = qr.customization?.fgColor || "#0f172a";
              const bg = qr.customization?.bgColor || "#ffffff";
              return (
                <div
                  key={qr._id}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:flex-row"
                >
                  {/* QR Thumbnail */}
                  <div className="flex flex-col items-center justify-between gap-2">
                    <div
                      id={`qr-svg-${qr._id}`}
                      className="rounded-xl border border-slate-700 p-3"
                      style={{ backgroundColor: bg }}
                    >
                      <QRCode
                        value={shortUrl}
                        size={108}
                        fgColor={fg}
                        bgColor={bg}
                        level={qr.customization?.level || "M"}
                      />
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const svg = document.querySelector(
                            `#qr-svg-${qr._id} svg`
                          );
                          downloadPngFromSvg(svg, `${qr.shortCode}.png`, bg);
                        }}
                        className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
                      >
                        PNG
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const svg = document.querySelector(
                            `#qr-svg-${qr._id} svg`
                          );
                          downloadSvgElement(svg, `${qr.shortCode}.svg`);
                        }}
                        className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
                      >
                        SVG
                      </button>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="truncate text-base font-semibold text-white">
                          {qr.title}
                        </h3>
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-medium uppercase text-slate-300">
                            {qr.category}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              qr.isActive
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-amber-500/15 text-amber-300"
                            }`}
                          >
                            {qr.isActive ? "Active" : "Paused"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2 space-y-1 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-500">Short:</span>
                          <a
                            href={shortUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="truncate font-mono text-indigo-400 hover:underline"
                          >
                            {shortUrl}
                          </a>
                          <button
                            type="button"
                            onClick={() => handleCopy(qr)}
                            className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300 hover:text-white cursor-pointer"
                          >
                            {copiedId === qr._id ? "Copied" : "Copy"}
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-500">Target:</span>
                          <span className="truncate text-slate-300">
                            {qr.destinationUrl}
                          </span>
                        </div>
                      </div>

                      {qr.tags?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {qr.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-400"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
                      <div className="flex items-center gap-4 text-xs">
                        <div>
                          <span className="font-bold text-white">
                            {qr.totalScans || 0}
                          </span>{" "}
                          <span className="text-slate-400">scans</span>
                        </div>
                        <div>
                          <span className="font-bold text-cyan-400">
                            {qr.uniqueScans || 0}
                          </span>{" "}
                          <span className="text-slate-400">unique</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(qr)}
                          className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                        >
                          Edit URL
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggle(qr)}
                          className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                        >
                          {qr.isActive ? "Pause" : "Activate"}
                        </button>
                        <Link
                          href={`/analytics/${qr._id}`}
                          className="rounded-lg bg-indigo-600/20 border border-indigo-500/40 px-2.5 py-1 text-xs font-semibold text-indigo-300 hover:bg-indigo-600/30"
                        >
                          Analytics
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(qr)}
                          className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Destination Modal */}
      {editingQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-white">
              Update Dynamic QR Destination
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Short code{" "}
              <span className="font-mono text-indigo-400">
                /{editingQr.shortCode}
              </span>{" "}
              stays identical—only the destination changes.
            </p>

            {editError && (
              <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  New Destination URL
                </label>
                <input
                  type="text"
                  required
                  value={editUrl}
                  onChange={(e) => setEditUrl(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white outline-none focus:border-indigo-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingQr(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
                >
                  {editSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AuthGuard>
  );
}
