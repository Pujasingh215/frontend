const express = require("express");
const QrCodeModel = require("../models/QrCodeModel");
const ScanEventModel = require("../models/ScanEventModel");
const { requireAuth } = require("../middleware/auth");
const { generateShortCode } = require("../utils/telemetry");

const router = express.Router();

function normalizeUrl(rawUrl) {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const { search = "", category = "", status = "" } = req.query;
    const filter = { userId: req.user.id };

    if (category && category !== "all") {
      filter.category = category;
    }
    if (status === "active") {
      filter.isActive = true;
    } else if (status === "paused") {
      filter.isActive = false;
    }
    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [
        { title: regex },
        { shortCode: regex },
        { destinationUrl: regex },
        { tags: regex },
      ];
    }

    const qrs = await QrCodeModel.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({ qrs });
  } catch (err) {
    console.error("List QR error:", err);
    return res.status(500).json({ message: "Failed to fetch QR codes" });
  }
});

router.post("/", async (req, res) => {
  try {
    const {
      title,
      destinationUrl,
      shortCode: requestedCode,
      category = "url",
      tags = [],
      expiresAt = null,
      maxScans = null,
      customization = {},
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Title is required" });
    }

    const normalizedUrl = normalizeUrl(destinationUrl);
    if (!isValidHttpUrl(normalizedUrl)) {
      return res
        .status(400)
        .json({ message: "Please provide a valid destination URL" });
    }

    let shortCode = (requestedCode || "").trim();
    if (shortCode) {
      if (!/^[a-zA-Z0-9_-]{3,32}$/.test(shortCode)) {
        return res.status(400).json({
          message:
            "Custom short code must be 3-32 characters (letters, numbers, - or _)",
        });
      }
      const existing = await QrCodeModel.findOne({ shortCode });
      if (existing) {
        return res
          .status(409)
          .json({ message: "This custom short code is already taken" });
      }
    } else {
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateShortCode(7);
        const exists = await QrCodeModel.exists({ shortCode: candidate });
        if (!exists) {
          shortCode = candidate;
          break;
        }
      }
      if (!shortCode) {
        shortCode = generateShortCode(9);
      }
    }

    const parsedTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean)
      : String(tags || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);

    const qr = await QrCodeModel.create({
      userId: req.user.id,
      title: title.trim(),
      shortCode,
      destinationUrl: normalizedUrl,
      category,
      tags: parsedTags,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      maxScans: maxScans ? Number(maxScans) : null,
      customization: {
        fgColor: customization.fgColor || "#0f172a",
        bgColor: customization.bgColor || "#ffffff",
        level: ["L", "M", "Q", "H"].includes(customization.level)
          ? customization.level
          : "M",
        size: Number(customization.size) || 220,
        label: (customization.label || "").trim(),
      },
    });

    return res.status(201).json({ qr });
  } catch (err) {
    console.error("Create QR error:", err);
    return res.status(500).json({ message: "Failed to create QR code" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const qr = await QrCodeModel.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!qr) {
      return res.status(404).json({ message: "QR code not found" });
    }
    return res.status(200).json({ qr });
  } catch (err) {
    console.error("Get QR error:", err);
    return res.status(500).json({ message: "Failed to fetch QR code" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const qr = await QrCodeModel.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!qr) {
      return res.status(404).json({ message: "QR code not found" });
    }

    const {
      title,
      destinationUrl,
      isActive,
      category,
      tags,
      expiresAt,
      maxScans,
      customization,
    } = req.body;

    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ message: "Title cannot be empty" });
      }
      qr.title = String(title).trim();
    }

    if (destinationUrl !== undefined) {
      const normalized = normalizeUrl(destinationUrl);
      if (!isValidHttpUrl(normalized)) {
        return res
          .status(400)
          .json({ message: "Please provide a valid destination URL" });
      }
      qr.destinationUrl = normalized;
    }

    if (typeof isActive === "boolean") {
      qr.isActive = isActive;
    }

    if (category !== undefined) {
      qr.category = category;
    }

    if (tags !== undefined) {
      qr.tags = Array.isArray(tags)
        ? tags.map((t) => String(t).trim()).filter(Boolean)
        : String(tags)
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);
    }

    if (expiresAt !== undefined) {
      qr.expiresAt = expiresAt ? new Date(expiresAt) : null;
    }

    if (maxScans !== undefined) {
      qr.maxScans = maxScans ? Number(maxScans) : null;
    }

    if (customization && typeof customization === "object") {
      qr.customization = {
        fgColor: customization.fgColor || qr.customization.fgColor,
        bgColor: customization.bgColor || qr.customization.bgColor,
        level: ["L", "M", "Q", "H"].includes(customization.level)
          ? customization.level
          : qr.customization.level,
        size: Number(customization.size) || qr.customization.size,
        label:
          customization.label !== undefined
            ? String(customization.label).trim()
            : qr.customization.label,
      };
    }

    await qr.save();
    return res.status(200).json({ qr });
  } catch (err) {
    console.error("Update QR error:", err);
    return res.status(500).json({ message: "Failed to update QR code" });
  }
});

router.patch("/:id/toggle", async (req, res) => {
  try {
    const qr = await QrCodeModel.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!qr) {
      return res.status(404).json({ message: "QR code not found" });
    }
    qr.isActive = !qr.isActive;
    await qr.save();
    return res.status(200).json({ qr });
  } catch (err) {
    console.error("Toggle QR error:", err);
    return res.status(500).json({ message: "Failed to toggle QR code" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const qr = await QrCodeModel.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!qr) {
      return res.status(404).json({ message: "QR code not found" });
    }
    await ScanEventModel.deleteMany({ qrCodeId: qr._id });
    return res.status(200).json({ message: "QR code deleted", id: qr._id });
  } catch (err) {
    console.error("Delete QR error:", err);
    return res.status(500).json({ message: "Failed to delete QR code" });
  }
});

module.exports = router;
