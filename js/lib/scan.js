/**
 * scan.js — QR / barcode scanning.
 *
 * Progressive enhancement:
 *   1. live camera via getUserMedia, decoded frame-by-frame with jsQR
 *   2. decode an uploaded/photographed image
 *   3. manual entry (always available)
 *
 * Camera is blocked in sandboxed previews and needs HTTPS — the caller degrades
 * to (2)/(3) automatically. No hard dependency: if jsQR is missing, camera
 * decoding is skipped but the rest still works.
 */
const hasJsQR = () => typeof window.jsQR !== "undefined";

export class CameraScanner {
  constructor(video, canvas, onResult) {
    this.video = video;
    this.canvas = canvas;
    this.onResult = onResult;
    this.stream = null;
    this.raf = null;
    this.last = null;
  }

  async start() {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera API not available");
    this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    this.video.srcObject = this.stream;
    await this.video.play();
    this.loop();
  }

  loop() {
    const tick = () => {
      if (!this.stream) return;
      if (this.video.readyState === this.video.HAVE_ENOUGH_DATA && hasJsQR()) {
        const c = this.canvas, ctx = c.getContext("2d");
        c.width = this.video.videoWidth;
        c.height = this.video.videoHeight;
        ctx.drawImage(this.video, 0, 0, c.width, c.height);
        const img = ctx.getImageData(0, 0, c.width, c.height);
        const code = window.jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
        if (code && code.data && code.data !== this.last) {
          this.last = code.data;
          this.onResult(code.data);
        }
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }
}

/** decode a QR from an uploaded image file; resolves to the string or null */
export async function decodeImageFile(file) {
  if (!hasJsQR()) throw new Error("decoder unavailable");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, c.width, c.height);
    const code = window.jsQR(data.data, data.width, data.height);
    return code ? code.data : null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
