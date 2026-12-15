const express = require("express");
const mongoose = require("mongoose");
const QrCodeModel = require("../models/QrCodeModel");
const ScanEventModel = require("../models/ScanEventModel");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth);

function parseDays(raw) {
  if (raw === "all") return null;
  const n = Number(raw);
  if ([7, 14, 30, 90].includes(n)) return n;
  return 30;
}

function buildDateBuckets(days) {
  const count = days || 30;
  const map = new Map();
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    map.set(key, { date: key, scans: 0, unique: 0 });
  }
  return map;
}

function summarizeCounts(events, field, fallback = "Unknown") {
  const total = events.length || 1;
  const counts = new Map();
  for (const ev of events) {
    const key = ev[field] || fallback;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({
      name,
      count,
      percentage: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count);
}

function aggregateEvents(events, days) {
  const timelineMap = buildDateBuckets(days);
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, scans: 0 }));

  for (const ev of events) {
    const dt = new Date(ev.scannedAt);
    const dateKey = dt.toISOString().slice(0, 10);
    if (timelineMap.has(dateKey)) {
      const bucket = timelineMap.get(dateKey);
      bucket.scans += 1;
      if (ev.isUnique) bucket.unique += 1;
    } else if (!days) {
      timelineMap.set(dateKey, {
        date: dateKey,
        scans: 1,
        unique: ev.isUnique ? 1 : 0,
      });
    }
    hourly[dt.getHours()].scans += 1;
  }

  const timeline = Array.from(timelineMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const locationCounts = new Map();
  const total = events.length || 1;
  for (const ev of events) {
    const country = ev.country || "Unknown";
    const city = ev.city || "Unknown";
    const key = `${country}__${city}`;
    const current = locationCounts.get(key) || { country, city, count: 0 };
    current.count += 1;
    locationCounts.set(key, current);
  }
  const locations = Array.from(locationCounts.values())
    .map((item) => ({
      ...item,
      percentage: Math.round((item.count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    timeline,
    hourlyDistribution: hourly,
    devices: summarizeCounts(events, "deviceType"),
    operatingSystems: summarizeCounts(events, "os"),
    browsers: summarizeCounts(events, "browser"),
    referrers: summarizeCounts(events, "referrer", "Direct"),
    languages: summarizeCounts(events, "language", "en").slice(0, 8),
    locations,
  };
}

router.get("/overview", async (req, res) => {
  try {
    const days = parseDays(req.query.days);
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const qrs = await QrCodeModel.find({ userId }).sort({ totalScans: -1 });
    const qrMap = new Map(qrs.map((q) => [q._id.toString(), q]));

    const eventFilter = { userId };
    if (days) {
      const since = new Date();
      since.setDate(since.getDate() - days);
      eventFilter.scannedAt = { $gte: since };
    }

    const events = await ScanEventModel.find(eventFilter)
      .sort({ scannedAt: -1 })
      .lean();

    const totalScans = qrs.reduce((sum, q) => sum + (q.totalScans || 0), 0);
    const uniqueScans = qrs.reduce((sum, q) => sum + (q.uniqueScans || 0), 0);
    const scansInPeriod = events.length;
    const uniqueInPeriod = events.filter((e) => e.isUnique).length;
    const activeQRs = qrs.filter((q) => q.isActive).length;
    const divisor = days || 30;

    const aggregated = aggregateEvents(events, days);

    const recentScans = events.slice(0, 25).map((ev) => {
      const qr = qrMap.get(ev.qrCodeId.toString());
      return {
        ...ev,
        qrTitle: qr ? qr.title : "Deleted QR",
      };
    });

    const topQRs = qrs.slice(0, 5).map((q) => ({
      _id: q._id,
      title: q.title,
      shortCode: q.shortCode,
      destinationUrl: q.destinationUrl,
      totalScans: q.totalScans,
      uniqueScans: q.uniqueScans,
      isActive: q.isActive,
      lastScannedAt: q.lastScannedAt,
    }));

    return res.status(200).json({
      summary: {
        totalQRs: qrs.length,
        activeQRs,
        totalScans,
        uniqueScans,
        scansInPeriod,
        uniqueInPeriod,
        avgScansPerDay: Number((scansInPeriod / divisor).toFixed(1)),
      },
      ...aggregated,
      topQRs,
      recentScans,
    });
  } catch (err) {
    console.error("Analytics overview error:", err);
    return res.status(500).json({ message: "Failed to load analytics overview" });
  }
});

router.get("/qr/:id", async (req, res) => {
  try {
    const days = parseDays(req.query.days);
    const qr = await QrCodeModel.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!qr) {
      return res.status(404).json({ message: "QR code not found" });
    }

    const eventFilter = { qrCodeId: qr._id };
    if (days) {
      const since = new Date();
      since.setDate(since.getDate() - days);
      eventFilter.scannedAt = { $gte: since };
    }

    const events = await ScanEventModel.find(eventFilter)
      .sort({ scannedAt: -1 })
      .lean();

    const aggregated = aggregateEvents(events, days);
    const scansInPeriod = events.length;
    const uniqueInPeriod = events.filter((e) => e.isUnique).length;
    const divisor = days || 30;

    const utmSources = summarizeCounts(
      events.filter((e) => e.utmSource),
      "utmSource"
    );
    const utmCampaigns = summarizeCounts(
      events.filter((e) => e.utmCampaign),
      "utmCampaign"
    );

    return res.status(200).json({
      qr,
      summary: {
        totalScans: qr.totalScans,
        uniqueScans: qr.uniqueScans,
        scansInPeriod,
        uniqueInPeriod,
        avgScansPerDay: Number((scansInPeriod / divisor).toFixed(1)),
      },
      ...aggregated,
      utmSources,
      utmCampaigns,
      recentScans: events.slice(0, 30),
    });
  } catch (err) {
    console.error("QR analytics error:", err);
    return res.status(500).json({ message: "Failed to load QR analytics" });
  }
});

router.get("/export", async (req, res) => {
  try {
    const { qrId = "", days: rawDays = "30" } = req.query;
    const days = parseDays(rawDays);

    const filter = { userId: req.user.id };
    if (qrId) {
      filter.qrCodeId = qrId;
    }
    if (days) {
      const since = new Date();
      since.setDate(since.getDate() - days);
      filter.scannedAt = { $gte: since };
    }

    const [qrs, events] = await Promise.all([
      QrCodeModel.find({ userId: req.user.id }).lean(),
      ScanEventModel.find(filter).sort({ scannedAt: -1 }).lean(),
    ]);

    const qrMap = new Map(qrs.map((q) => [q._id.toString(), q.title]));
    const headers = [
      "Scanned At",
      "Short Code",
      "QR Title",
      "Unique",
      "Device Type",
      "OS",
      "Browser",
      "Country",
      "City",
      "Referrer",
      "UTM Source",
      "UTM Medium",
      "UTM Campaign",
    ];

    const escapeCsv = (val) => {
      const str = String(val ?? "");
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = events.map((ev) => [
      new Date(ev.scannedAt).toISOString(),
      ev.shortCode,
      qrMap.get(ev.qrCodeId.toString()) || "",
      ev.isUnique ? "Yes" : "No",
      ev.deviceType,
      ev.os,
      ev.browser,
      ev.country,
      ev.city,
      ev.referrer,
      ev.utmSource,
      ev.utmMedium,
      ev.utmCampaign,
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="qr-analytics-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    return res.status(200).send(csv);
  } catch (err) {
    console.error("CSV export error:", err);
    return res.status(500).json({ message: "Failed to export analytics" });
  }
});

router.post("/simulate/:id", async (req, res) => {
  try {
    const qr = await QrCodeModel.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!qr) {
      return res.status(404).json({ message: "QR code not found" });
    }

    const devices = [
      { deviceType: "Mobile", os: "iOS", browser: "Safari" },
      { deviceType: "Mobile", os: "Android", browser: "Chrome" },
      { deviceType: "Desktop", os: "Windows", browser: "Chrome" },
      { deviceType: "Desktop", os: "macOS", browser: "Safari" },
      { deviceType: "Tablet", os: "iOS", browser: "Safari" },
      { deviceType: "Desktop", os: "Windows", browser: "Edge" },
    ];
    const places = [
      { country: "United States", region: "CA", city: "San Francisco" },
      { country: "India", region: "MH", city: "Mumbai" },
      { country: "United Kingdom", region: "ENG", city: "London" },
      { country: "Germany", region: "BE", city: "Berlin" },
      { country: "Canada", region: "ON", city: "Toronto" },
    ];
    const referrers = ["Direct", "instagram.com", "linkedin.com", "x.com", "google.com"];
    const campaigns = ["", "spring_launch", "packaging_v2", "event_booth"];

    const count = 20;
    const docs = [];
    let uniqueAdded = 0;

    for (let i = 0; i < count; i++) {
      const d = devices[Math.floor(Math.random() * devices.length)];
      const p = places[Math.floor(Math.random() * places.length)];
      const ref = referrers[Math.floor(Math.random() * referrers.length)];
      const camp = campaigns[Math.floor(Math.random() * campaigns.length)];
      const isUnique = Math.random() > 0.3;
      if (isUnique) uniqueAdded += 1;

      const scannedAt = new Date();
      scannedAt.setDate(scannedAt.getDate() - Math.floor(Math.random() * 14));
      scannedAt.setHours(Math.floor(Math.random() * 24));
      scannedAt.setMinutes(Math.floor(Math.random() * 60));

      docs.push({
        qrCodeId: qr._id,
        userId: qr.userId,
        shortCode: qr.shortCode,
        visitorHash: `sim_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 8)}`,
        isUnique,
        ipMasked: "192.168.1.0",
        country: p.country,
        region: p.region,
        city: p.city,
        deviceType: d.deviceType,
        os: d.os,
        browser: d.browser,
        referrer: ref,
        utmSource: camp ? "qr_print" : "",
        utmMedium: camp ? "offline" : "",
        utmCampaign: camp,
        language: "en-US",
        scannedAt,
      });
    }

    await ScanEventModel.insertMany(docs);
    await QrCodeModel.updateOne(
      { _id: qr._id },
      {
        $inc: { totalScans: count, uniqueScans: uniqueAdded },
        $set: { lastScannedAt: new Date() },
      }
    );

    return res.status(201).json({ message: `Simulated ${count} scan events`, count });
  } catch (err) {
    console.error("Simulate error:", err);
    return res.status(500).json({ message: "Failed to simulate scans" });
  }
});

module.exports = router;
