export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export function getShortUrl(shortCode) {
  return `${API_BASE}/r/${shortCode}`;
}

export function getAuthToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("pulseqr_token");
}

export function setAuthToken(token) {
  if (typeof window === "undefined") return;
  if (token) {
    localStorage.setItem("pulseqr_token", token);
  } else {
    localStorage.removeItem("pulseqr_token");
  }
}

export async function apiFetch(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json()
    : await res.text();

  if (!res.ok) {
    const message =
      typeof data === "object" && data?.message
        ? data.message
        : `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return data;
}

export function downloadSvgElement(svgEl, filename = "qr-code.svg") {
  if (!svgEl) return;
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(svgEl);
  const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadPngFromSvg(
  svgEl,
  filename = "qr-code.png",
  bgColor = "#ffffff",
  scale = 4
) {
  if (!svgEl) return;
  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(svgEl);
  const svgBlob = new Blob([svgString], {
    type: "image/svg+xml;charset=utf-8",
  });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const padding = 24 * scale;
    const width = (img.width || 220) * scale + padding * 2;
    const height = (img.height || 220) * scale + padding * 2;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, padding, padding, width - padding * 2, height - padding * 2);
    URL.revokeObjectURL(url);

    const pngUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = filename;
    link.click();
  };
  img.src = url;
}
