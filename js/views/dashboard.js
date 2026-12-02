/** views/dashboard.js — shop-floor overview from local IndexedDB state. */
import * as db from "../lib/db.js";
import { on } from "../lib/bus.js";
import { fmt, timeago, mount, h } from "../lib/format.js";

let wired = false;

export async function renderDashboard() {
  if (!wired) { ["drums:changed", "runs:changed", "outbox:changed", "resin:changed"].forEach((t) => on(t, renderDashboard)); wired = true; }

  const [drums, runs, resin, outbox, labels] = await Promise.all([
    db.all("drums"), db.all("runs"), db.all("resin"), db.all("outbox"), db.all("labels"),
  ]);
  const placed = drums.filter((d) => d.status === "placed").length;
  const pending = outbox.filter((e) => e.status === "pending").length;

  document.getElementById("d_drums").textContent = fmt(drums.length);
  document.getElementById("d_placed").textContent = fmt(placed);
  document.getElementById("d_runs").textContent = fmt(runs.length);
  document.getElementById("d_pending").textContent = fmt(pending);

  // recent activity from the outbox (newest first)
  const recent = outbox.slice().sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 10);
  mount("d_activity", h("div", {},
    recent.length ? recent.map((e) =>
      h("div", { class: "row" },
        h("span", { class: `tag ${e.status === "synced" ? "t-ok" : "t-warn"}` }, e.type),
        h("span", { class: "row-main mono" }, JSON.stringify(e.payload)),
        h("span", { class: "tiny" }, timeago(e.ts) + " ago"))
    ) : h("span", { class: "tiny" }, "No activity yet — create a winding run or scan a drum.")));

  // storage footprint
  document.getElementById("d_storage").textContent =
    `${drums.length} drums · ${runs.length} runs · ${resin.length} resin · ${labels.length} labels · ${outbox.length} events (IndexedDB)`;
}
