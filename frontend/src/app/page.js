"use client";

import { useState } from "react";
import Link from "next/link";
import QRCode from "react-qr-code";
import { useAuth } from "@/context/AuthContext";

const features = [
  {
    title: "Editable Destinations",
    desc: "Update the target URL anytime without reprinting flyers, packaging, or menus.",
    badge: "Dynamic Redirects",
  },
  {
    title: "Complete Scan Telemetry",
    desc: "Track total & unique scans, device types, OS, browsers, referrers, and hourly heat.",
    badge: "Real-Time Analytics",
  },
  {
    title: "Custom Branded Styling",
    desc: "Customize foreground/background colors, error correction, labels, and export SVG or PNG.",
    badge: "Studio Export",
  },
  {
    title: "Campaign Controls",
    desc: "Pause or resume QR codes, set expiration dates, cap max scans, and export CSV reports.",
    badge: "Smart Rules",
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const [demoUrl, setDemoUrl] = useState("https://pulseqr.io/launch");
  const [demoColor, setDemoColor] = useState("#312e81");

  return (
    <div className="relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 flex justify-center blur-3xl">
        <div className="h-72 w-[48rem] rounded-full bg-gradient-to-tr from-indigo-600/25 via-cyan-500/15 to-purple-600/20" />
      </div>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
              Dynamic QR Generation + Complete Analytics
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              One QR code.{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">
                Infinite destinations
              </span>{" "}
              &amp; live insights.
            </h1>

            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-400">
              Generate branded dynamic QR codes in seconds, route scans through
              lightning-fast short links, update destinations on the fly, and
              inspect every scan by device, OS, browser, location, and time.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href={user ? "/qr-generator" : "/signup"}
                className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-indigo-600/25 transition hover:bg-indigo-500"
              >
                {user ? "Open QR Studio" : "Start Free"}
              </Link>
              <Link
                href={user ? "/analytics" : "/login"}
                className="rounded-xl border border-slate-700 bg-slate-900/80 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
              >
                {user ? "View Analytics" : "Sign in to Dashboard"}
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-slate-800/80 pt-8">
              <div>
                <p className="text-2xl font-bold text-white">100%</p>
                <p className="text-xs text-slate-400">Editable after print</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">SVG &amp; PNG</p>
                <p className="text-xs text-slate-400">Vector &amp; HD export</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">Real-Time</p>
                <p className="text-xs text-slate-400">Device, OS &amp; geo logs</p>
              </div>
            </div>
          </div>

          {/* Interactive Live Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6 shadow-2xl backdrop-blur">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Interactive Preview
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                  Live Render
                </span>
              </div>

              <div className="flex flex-col items-center rounded-xl border border-slate-800 bg-white p-6">
                <QRCode
                  value={demoUrl || "https://pulseqr.io"}
                  size={196}
                  fgColor={demoColor}
                  bgColor="#ffffff"
                  level="M"
                />
                <span className="mt-3 text-xs font-semibold tracking-wide text-slate-700">
                  SCAN ME
                </span>
              </div>

              <div className="mt-5 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-400">
                    Test Destination URL
                  </label>
                  <input
                    type="text"
                    value={demoUrl}
                    onChange={(e) => setDemoUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Quick Palette</span>
                  <div className="flex items-center gap-2">
                    {["#312e81", "#0f172a", "#065f46", "#881337", "#0369a1"].map(
                      (c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setDemoColor(c)}
                          className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
                            demoColor === c
                              ? "border-white scale-110"
                              : "border-transparent"
                          }`}
                          style={{ backgroundColor: c }}
                          aria-label={`Color ${c}`}
                        />
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="mt-20 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-800/90 bg-slate-900/50 p-6 transition hover:border-indigo-500/40"
            >
              <span className="inline-block rounded-md bg-indigo-500/15 px-2.5 py-1 text-[11px] font-semibold text-indigo-300">
                {f.badge}
              </span>
              <h3 className="mt-4 text-base font-semibold text-white">
                {f.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
