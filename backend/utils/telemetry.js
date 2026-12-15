const crypto = require("node:crypto");

function parseUserAgent(ua = "") {
  const s = ua.toLowerCase();

  let deviceType = "Desktop";
  if (/bot|crawl|spider|slurp|mediapartners|headless|curl|wget|python-requests/i.test(s)) {
    deviceType = "Bot";
  } else if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(s)) {
    deviceType = "Tablet";
  } else if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini|webos/i.test(s)) {
    deviceType = "Mobile";
  } else if (!s) {
    deviceType = "Unknown";
  }

  let os = "Unknown";
  if (/iphone|ipad|ipod/i.test(s)) os = "iOS";
  else if (/android/i.test(s)) os = "Android";
  else if (/windows/i.test(s)) os = "Windows";
  else if (/mac os x|macintosh/i.test(s)) os = "macOS";
  else if (/cros/i.test(s)) os = "ChromeOS";
  else if (/linux/i.test(s)) os = "Linux";

  let browser = "Unknown";
  if (/edg\//i.test(s)) browser = "Edge";
  else if (/opr\/|opera/i.test(s)) browser = "Opera";
  else if (/samsungbrowser/i.test(s)) browser = "Samsung Internet";
  else if (/firefox|fxios/i.test(s)) browser = "Firefox";
  else if (/chrome|crios/i.test(s) && !/edg/i.test(s)) browser = "Chrome";
  else if (/safari/i.test(s) && !/chrome|crios/i.test(s)) browser = "Safari";

  return { deviceType, os, browser };
}

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || "127.0.0.1";
}

function maskIp(ip = "") {
  if (ip.includes(":")) {
    const parts = ip.split(":");
    return `${parts.slice(0, 3).join(":")}::*`;
  }
  const parts = ip.split(".");
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
  }
  return "0.0.0.0";
}

function buildVisitorHash(ip, ua, qrCodeId) {
  return crypto
    .createHash("sha256")
    .update(`${ip}|${ua}|${qrCodeId}`)
    .digest("hex")
    .slice(0, 24);
}

function parseReferrer(ref = "") {
  if (!ref) return "Direct";
  try {
    const url = new URL(ref);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return "Direct";
  }
}

function parseLanguage(header = "") {
  if (!header) return "en";
  return header.split(",")[0].split(";")[0].trim() || "en";
}

function extractGeoFromHeaders(req, ip) {
  const country =
    req.headers["cf-ipcountry"] ||
    req.headers["x-vercel-ip-country"] ||
    req.headers["x-country-code"] ||
    (ip === "127.0.0.1" || ip === "::1" || ip.startsWith("::ffff:127.")
      ? "Localhost"
      : "Unknown");

  const region =
    req.headers["x-vercel-ip-country-region"] ||
    req.headers["x-region"] ||
    "Unknown";

  const city =
    req.headers["x-vercel-ip-city"] ||
    req.headers["cf-ipcity"] ||
    req.headers["x-city"] ||
    (country === "Localhost" ? "Local Dev" : "Unknown");

  return {
    country: String(country),
    region: String(region),
    city: String(city),
  };
}

function generateShortCode(length = 7) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(length);
  let code = "";
  for (let i = 0; i < length; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

module.exports = {
  parseUserAgent,
  getClientIp,
  maskIp,
  buildVisitorHash,
  parseReferrer,
  parseLanguage,
  extractGeoFromHeaders,
  generateShortCode,
};
