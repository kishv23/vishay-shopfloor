/**
 * qr.js — QR code generation (wraps node-qrcode, loaded from CDN).
 * Falls back gracefully if the library did not load.
 */
export const available = () => typeof window.QRCode !== "undefined";

export function toCanvas(canvas, text, size = 160) {
  return new Promise((resolve, reject) => {
    if (!available()) return reject(new Error("QR library unavailable"));
    window.QRCode.toCanvas(
      canvas, text,
      { width: size, margin: 1, color: { dark: "#0b0f14", light: "#ffffff" } },
      (err) => (err ? reject(err) : resolve(canvas))
    );
  });
}

export function toDataURL(text, size = 220) {
  return new Promise((resolve, reject) => {
    if (!available()) return reject(new Error("QR library unavailable"));
    window.QRCode.toDataURL(
      text, { width: size, margin: 1 },
      (err, url) => (err ? reject(err) : resolve(url))
    );
  });
}
