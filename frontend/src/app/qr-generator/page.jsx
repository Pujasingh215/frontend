"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import QRCode from "react-qr-code";
import AuthGuard from "@/components/AuthGuard";
import {
  apiFetch,
  downloadPngFromSvg,
  downloadSvgElement,
  getShortUrl,
} from "@/lib/api";

const PRESET_COLORS = [
  "#0f172a",
  "#312e81",
  "#0369a1",
  "#065f46",
  "#881337",
  "#7c2d12",
];

const CATEGORIES = [
  { value: "url", label: "Website / URL" },
  { value: "campaign", label: "Marketing Campaign" },
  { value: "menu", label: "Digital Menu" },
  { value: "product", label: "Product Packaging" },
  { value: "event", label: "Event / Ticket" },
  { value: "social", label: "Social Profile" },
  { value: "other", label: "Other" },
];

export default function QrStudioPage() {
  const qrWrapperRef = useRef(null);

  const [title, setTitle] = useState("");
  const [destinationUrl, setDestinationUrl] = useState("https://");
  const [shortCode, setShortCode] = useState("");
  const [category, setCategory] = useState("url");
  const [tags, setTags] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [maxScans, setMaxScans] = useState("");

  const [fgColor, setFgColor] = useState("#0f172a");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [level, setLevel] = useState("M");
  const [label, setLabel] = useState("SCAN ME");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdQr, setCreatedQr] = useState(null);
  const [copied, setCopied] = useState(false);

  const previewUrl = createdQr
    ? getShortUrl(createdQr.shortCode)
    : shortCode.trim()
      ? getShortUrl(shortCode.trim())
      : destinationUrl && destinationUrl !== "https://"
        ? destinationUrl
        : "https://pulseqr.io/preview";

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await apiFetch("/qr", {
        method: "POST",
        body: JSON.stringify({
          title,
          destinationUrl,
          shortCode: shortCode.trim() || undefined,
          category,
          tags,
          expiresAt: expiresAt || null,
          maxScans: maxScans ? Number(maxScans) : null,
          customization: {
            fgColor,
            bgColor,
            level,
            size: 220,
            label,
          },
        }),
      });
      setCreatedQr(data.qr);
    } catch (err) {
      setError(err.message || "Failed to generate dynamic QR code");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setCreatedQr(null);
    setTitle("");
    setDestinationUrl("https://");
    setShortCode("");
    setTags("");
    setExpiresAt("");
    setMaxScans("");
    setError("");
  };

  const handleCopyShortUrl = async () => {
    if (!createdQr) return;
    await navigator.clipboard.writeText(getShortUrl(createdQr.shortCode));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const getSvgNode = () => qrWrapperRef.current?.querySelector("svg") || null;

  return (
    <AuthGuard>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              Dynamic QR Studio
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Create trackable QR codes whose destination URL can be updated
              anytime.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:text-white"
          >
            Manage My QRs &rarr;
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Form */}
          <form
            onSubmit={handleCreate}
            className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 lg:col-span-7"
          >
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                {error}
              </div>
            )}

            {createdQr && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-emerald-300">
                      Dynamic QR Code Created!
                    </p>
                    <p className="mt-0.5 text-xs text-emerald-200/80">
                      Short URL:{" "}
                      <span className="font-mono">
                        {getShortUrl(createdQr.shortCode)}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/analytics/${createdQr._id}`}
                      className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                    >
                      View Analytics
                    </Link>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="rounded-lg border border-emerald-500/40 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/20 cursor-pointer"
                    >
                      Create Another
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                  QR Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Summer Launch Flyer"
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                  Destination URL *
                </label>
                <input
                  type="text"
                  required
                  value={destinationUrl}
                  onChange={(e) => setDestinationUrl(e.target.value)}
                  placeholder="https://example.com/offer"
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Scans route through your dynamic short link, so you can change
                  this URL later.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                  Custom Short Slug (optional)
                </label>
                <input
                  type="text"
                  value={shortCode}
                  onChange={(e) => setShortCode(e.target.value)}
                  placeholder="e.g. summer-2026"
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-4 py-2.5 text-sm font-mono text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="print, booth, q2"
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                    Expires At
                  </label>
                  <input
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2.5 text-xs text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                    Max Scans
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={maxScans}
                    onChange={(e) => setMaxScans(e.target.value)}
                    placeholder="Unlimited"
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Styling */}
            <div className="border-t border-slate-800 pt-5">
              <h2 className="mb-4 text-sm font-semibold text-white">
                Design &amp; Error Correction
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs text-slate-400">
                    Foreground Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={fgColor}
                      onChange={(e) => setFgColor(e.target.value)}
                      className="h-9 w-11 cursor-pointer rounded border border-slate-700 bg-transparent"
                    />
                    <div className="flex gap-1.5">
                      {PRESET_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setFgColor(c)}
                          className={`h-6 w-6 rounded-full border-2 cursor-pointer ${
                            fgColor === c ? "border-white" : "border-transparent"
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label={`Select color ${c}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-slate-400">
                    Background Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="h-9 w-11 cursor-pointer rounded border border-slate-700 bg-transparent"
                    />
                    <span className="font-mono text-xs text-slate-400">
                      {bgColor}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-slate-400">
                    Error Correction
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
                  >
                    <option value="L">L — Low (7%)</option>
                    <option value="M">M — Medium (15%)</option>
                    <option value="Q">Q — Quartile (25%)</option>
                    <option value="H">H — High (30%)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-slate-400">
                    Frame Label
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="SCAN ME"
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Generating Dynamic QR..." : "Generate Dynamic QR Code"}
            </button>
          </form>

          {/* Right: Live Preview & Export */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {createdQr ? "Active Dynamic QR" : "Live Studio Preview"}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    createdQr
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-indigo-500/15 text-indigo-300"
                  }`}
                >
                  {createdQr ? "Saved & Trackable" : "Draft Preview"}
                </span>
              </div>

              <div
                ref={qrWrapperRef}
                className="flex flex-col items-center justify-center rounded-2xl border border-slate-800 p-8 shadow-inner"
                style={{ backgroundColor: bgColor }}
              >
                <QRCode
                  value={previewUrl}
                  size={220}
                  fgColor={fgColor}
                  bgColor={bgColor}
                  level={level}
                />
                {label && (
                  <p
                    className="mt-4 text-xs font-bold tracking-[0.2em] uppercase"
                    style={{ color: fgColor }}
                  >
                    {label}
                  </p>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <p className="text-[11px] uppercase tracking-wider text-slate-500">
                  Encoded Redirect URL
                </p>
                <p className="mt-1 truncate font-mono text-xs text-indigo-300">
                  {previewUrl}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    downloadPngFromSvg(
                      getSvgNode(),
                      `${createdQr?.shortCode || "pulseqr"}.png`,
                      bgColor
                    )
                  }
                  className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700 cursor-pointer"
                >
                  Download PNG
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadSvgElement(
                      getSvgNode(),
                      `${createdQr?.shortCode || "pulseqr"}.svg`
                    )
                  }
                  className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700 cursor-pointer"
                >
                  Download SVG
                </button>
              </div>

              {createdQr && (
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleCopyShortUrl}
                    className="rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2.5 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20 cursor-pointer"
                  >
                    {copied ? "Copied!" : "Copy Short Link"}
                  </button>
                  <a
                    href={getShortUrl(createdQr.shortCode)}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-center text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                  >
                    Test Live Scan &#8599;
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
