/** views/scanview.js — scan console: camera (jsQR) + image upload + manual, then place the drum. */
import * as db from "../lib/db.js";
import { CameraScanner, decodeImageFile } from "../lib/scan.js";
import { placeDrum } from "../data/actions.js";
import { h, mount } from "../lib/format.js";
import { toast } from "../lib/bus.js";

let scanner = null;
const GRID = [];
for (const r of "ABCD") for (let c = 1; c <= 3; c++) GRID.push(r + c);

async function onCode(value) {
  const code = String(value).trim();
  const result = document.getElementById("scanResult");
  const drum = await db.get("drums", code);
  if (drum) {
    result.innerHTML = "";
    result.append(
      h("div", { class: "scan-hit" },
        h("div", { class: "detail-h" }, `${drum.id} — ${drum.type} · ${drum.qty}u`),
        h("div", { class: "kv" }, h("span", {}, "Order · RA"), h("b", { class: "mono" }, `${drum.order} · ${drum.ra}`)),
        h("div", { class: "kv" }, h("span", {}, "Status"), h("b", {}, drum.status + (drum.cell ? " @ " + drum.cell : ""))),
        h("div", { class: "field" }, h("label", {}, "Place into cell"),
          h("div", { class: "cell-pick" }, GRID.map((cell) =>
            h("button", { class: "cellbtn", onclick: async () => { await placeDrum(drum.id, cell); onCode(code); } }, cell))))));
  } else {
    result.innerHTML = `<div class="scan-miss">Scanned <b class="mono">${code}</b> — not a known drum. Create it in the Winding wizard first.</div>`;
  }
}

export function renderScan() {
  const manual = document.getElementById("scanManual");
  if (!manual.dataset.wired) {
    document.getElementById("scanManualBtn").onclick = () => { const v = manual.value.trim(); if (v) onCode(v); };
    manual.addEventListener("keydown", (e) => { if (e.key === "Enter") { const v = manual.value.trim(); if (v) onCode(v); } });

    const file = document.getElementById("scanFile");
    file.onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { const code = await decodeImageFile(f); code ? onCode(code) : toast("No QR found in image", "warn"); }
      catch (err) { toast(err.message, "warn"); }
    };

    const camBtn = document.getElementById("scanCamBtn");
    camBtn.onclick = async () => {
      if (scanner) { scanner.stop(); scanner = null; camBtn.textContent = "▶ Start camera"; document.getElementById("scanVideo").style.display = "none"; return; }
      try {
        const v = document.getElementById("scanVideo"), c = document.getElementById("scanCanvas");
        v.style.display = "block";
        scanner = new CameraScanner(v, c, (code) => { onCode(code); toast("Scanned " + code, "ok"); });
        await scanner.start();
        camBtn.textContent = "■ Stop camera";
      } catch (err) {
        toast("Camera unavailable here — use image upload or manual entry", "warn");
        document.getElementById("scanVideo").style.display = "none";
        scanner = null;
      }
    };
    manual.dataset.wired = "1";
  }
}

export function stopScan() { if (scanner) { scanner.stop(); scanner = null; } }
