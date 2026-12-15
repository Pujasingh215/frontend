const express = require("express");
const QrCodeModel = require("../models/QrCodeModel");
const ScanEventModel = require("../models/ScanEventModel");
const {
  parseUserAgent,
  getClientIp,
  maskIp,
  buildVisitorHash,
  parseReferrer,
  parseLanguage,
  extractGeoFromHeaders,
} = require("../utils/telemetry");

const router = express.Router();

function statusPage(title, message) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0b0f19; color: #f8fafc; display: grid; place-items: center; min-height: 100vh; padding: 24px; }
    .card { max-width: 440px; background: #111827; border: 1px solid #1f2937; border-radius: 16px; padding: 32px; text-align: center; box-shadow: 0 20px 50px rgba(0,0,0,0.4); }
    h1 { margin: 0 0 12px; font-size: 22px; }
    p { margin: 0; color: #94a3b8; line-height: 1.6; font-size: 15px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${title}</h1>
    <p>${message}</p>
  </div>
</body>
</html>`;
}

router.get("/:shortCode", async (req, res) => {
  try {
    const { shortCode } = req.params;
    const qr = await QrCodeModel.findOne({ shortCode });

    if (!qr) {
      return res
        .status(404)
        .send(statusPage("QR Code Not Found", "This dynamic QR code does not exist or has been removed."));
    }

    if (!qr.isActive) {
      return res
        .status(410)
        .send(statusPage("QR Code Paused", "The owner of this dynamic QR code has temporarily paused it."));
    }

    if (qr.expiresAt && new Date() > new Date(qr.expiresAt)) {
      return res
        .status(410)
        .send(statusPage("QR Code Expired", "This dynamic QR code has passed its expiration date."));
    }

    if (qr.maxScans && qr.totalScans >= qr.maxScans) {
      return res
        .status(410)
        .send(statusPage("Scan Limit Reached", "This dynamic QR code has reached its maximum allowed scans."));
    }

    const ua = req.headers["user-agent"] || "";
    const ip = getClientIp(req);
    const { deviceType, os, browser } = parseUserAgent(ua);
    const visitorHash = buildVisitorHash(ip, ua, qr._id.toString());
    const { country, region, city } = extractGeoFromHeaders(req, ip);
    const referrer = parseReferrer(req.headers.referer || req.headers.referrer || "");
    const language = parseLanguage(req.headers["accept-language"] || "");

    const existingVisitor = await ScanEventModel.exists({
      qrCodeId: qr._id,
      visitorHash,
    });
    const isUnique = !existingVisitor;

    await Promise.all([
      ScanEventModel.create({
        qrCodeId: qr._id,
        userId: qr.userId,
        shortCode: qr.shortCode,
        visitorHash,
        isUnique,
        ipMasked: maskIp(ip),
        country,
        region,
        city,
        deviceType,
        os,
        browser,
        referrer,
        utmSource: String(req.query.utm_source || ""),
        utmMedium: String(req.query.utm_medium || ""),
        utmCampaign: String(req.query.utm_campaign || ""),
        language,
        scannedAt: new Date(),
      }),
      QrCodeModel.updateOne(
        { _id: qr._id },
        {
          $inc: {
            totalScans: 1,
            uniqueScans: isUnique ? 1 : 0,
          },
          $set: { lastScannedAt: new Date() },
        }
      ),
    ]);

    return res.redirect(302, qr.destinationUrl);
  } catch (err) {
    console.error("Redirect error:", err);
    return res
      .status(500)
      .send(statusPage("Redirect Error", "Something went wrong while processing this QR code."));
  }
});

module.exports = router;
