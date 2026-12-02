/**
 * app.js — bootstrap, seed, service-worker registration and hash router.
 */
import * as db from "./lib/db.js";
import { seedIfEmpty } from "./data/seed.js";
import { toast } from "./lib/bus.js";
import { renderDashboard } from "./views/dashboard.js";
import { renderWinding } from "./views/winding.js";
import { renderScan, stopScan } from "./views/scanview.js";
import { renderInventory } from "./views/inventory.js";
import { renderLabels } from "./views/labels.js";
import { renderOutbox } from "./views/outbox.js";

const VIEWS = {
  dash: renderDashboard,
  winding: renderWinding,
  scan: renderScan,
  inventory: renderInventory,
  labels: renderLabels,
  outbox: renderOutbox,
};

function show(id) {
  if (!VIEWS[id]) id = "dash";
  if (id !== "scan") stopScan(); // release the camera when leaving the scan tab
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.s === id));
  document.querySelectorAll("section").forEach((s) => s.classList.toggle("active", s.id === id));
  VIEWS[id]();
}

async function boot() {
  await db.open();
  const seeded = await seedIfEmpty();
  if (seeded) toast("Loaded demo data", "info");

  document.querySelectorAll(".tab").forEach((t) => (t.onclick = () => { location.hash = t.dataset.s; }));
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));

  document.getElementById("resetBtn").onclick = async () => {
    await db.reset(); await seedIfEmpty(); toast("Demo data reset", "ok"); show(location.hash.slice(1) || "dash");
  };

  // library availability banner (graceful if a CDN is blocked)
  const libs = { QRCode: "QR labels", jsQR: "camera scan", XLSX: "Excel import" };
  const missing = Object.entries(libs).filter(([g]) => typeof window[g] === "undefined").map(([, n]) => n);
  if (missing.length) document.getElementById("libNote").textContent = "Optional features offline: " + missing.join(", ");

  // register the service worker for offline (ignored in sandboxed previews)
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  show(location.hash.slice(1) || "dash");
}

document.addEventListener("DOMContentLoaded", boot);
