/**
 * views/labels.js — serial number + QR label generator.
 * Generates Datamatrix-style serials, renders a printable QR label on canvas,
 * saves to IndexedDB, and supports print (window.print) where allowed.
 */
import * as db from "../lib/db.js";
import { on } from "../lib/bus.js";
import { toCanvas, available as qrAvailable } from "../lib/qr.js";
import { saveLabel } from "../data/actions.js";
import { h, mount, timeago } from "../lib/format.js";
import { toast } from "../lib/bus.js";

let seq = 1540;
let wired = false;

async function generate() {
  const drumSel = document.getElementById("lblDrum");
  const drumId = drumSel.value;
  const qtyEl = document.getElementById("lblQty");
  const n = Math.max(1, Math.min(24, Number(qtyEl.value) || 1));
  const sheet = document.getElementById("lblSheet");
  sheet.innerHTML = "";
  const prefix = "318360";
  for (let i = 0; i < n; i++) {
    const serial = prefix + (seq++);
    const payload = JSON.stringify({ s: serial, d: drumId });
    const cell = h("div", { class: "label" });
    const canvas = h("canvas", { width: 120, height: 120 });
    cell.append(canvas, h("div", { class: "label-txt" }, h("b", {}, serial), h("span", { class: "tiny" }, drumId)));
    sheet.appendChild(cell);
    if (qrAvailable()) { try { await toCanvas(canvas, payload, 120); } catch { /* fallback below */ } }
    else { const ctx = canvas.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 120, 120); ctx.fillStyle = "#0b0f14"; ctx.font = "10px monospace"; ctx.fillText("QR n/a", 36, 62); }
    await saveLabel({ serial, drum: drumId, ts: new Date().toISOString() });
  }
  toast(`Generated ${n} label${n > 1 ? "s" : ""}`, "ok");
  refreshRecent();
}

async function refreshDrums() {
  const sel = document.getElementById("lblDrum");
  const drums = await db.all("drums");
  sel.innerHTML = "";
  drums.forEach((d) => sel.appendChild(h("option", { value: d.id }, `${d.id} · ${d.order}`)));
  if (!drums.length) sel.appendChild(h("option", { value: "—" }, "— no drums —"));
}

async function refreshRecent() {
  const labels = (await db.all("labels")).sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 12);
  mount("lblRecent", h("div", {}, labels.length
    ? labels.map((l) => h("div", { class: "row" }, h("span", { class: "mono" }, l.serial), h("span", { class: "tiny" }, l.drum), h("span", { class: "tiny" }, timeago(l.ts) + " ago")))
    : h("span", { class: "tiny" }, "No labels yet.")));
}

export function renderLabels() {
  if (!wired) {
    document.getElementById("lblGen").onclick = generate;
    document.getElementById("lblPrint").onclick = () => {
      try { window.print(); } catch { toast("Printing is blocked in this preview — works on the deployed site", "warn"); }
    };
    on("drums:changed", refreshDrums);
    wired = true;
  }
  refreshDrums();
  refreshRecent();
}
