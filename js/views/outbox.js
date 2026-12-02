/** views/outbox.js — offline-first sync queue → data platform. */
import * as db from "../lib/db.js";
import { on, toast } from "../lib/bus.js";
import { sync } from "../data/actions.js";
import { h, mount, timeago } from "../lib/format.js";

let wired = false;

async function draw() {
  const items = (await db.all("outbox")).sort((a, b) => new Date(b.ts) - new Date(a.ts));
  const pending = items.filter((e) => e.status === "pending").length;
  document.getElementById("ob_pending").textContent = pending;
  document.getElementById("ob_synced").textContent = items.filter((e) => e.status === "synced").length;
  document.getElementById("ob_total").textContent = items.length;

  mount("obTable", h("table", {},
    h("tr", {}, h("th", {}, "Status"), h("th", {}, "Event"), h("th", {}, "Payload"), h("th", {}, "When")),
    items.slice(0, 40).map((e) => h("tr", {},
      h("td", {}, h("span", { class: "tag " + (e.status === "synced" ? "t-ok" : "t-warn") }, e.status)),
      h("td", { class: "mono" }, e.type),
      h("td", { class: "mono tiny" }, JSON.stringify(e.payload)),
      h("td", { class: "tiny" }, timeago(e.ts) + " ago")))));
}

function setNet() {
  const el = document.getElementById("ob_net");
  const online = navigator.onLine;
  el.textContent = online ? "online" : "offline";
  el.className = "net " + (online ? "on" : "off");
}

export function renderOutbox() {
  if (!wired) {
    document.getElementById("obSync").onclick = async () => { await sync(); draw(); };
    document.getElementById("obOffline").onclick = () => {
      // simulate going offline for the demo
      toast("Simulated offline — new events will queue until you sync", "info");
    };
    on("outbox:changed", draw);
    window.addEventListener("online", () => { setNet(); toast("Back online", "ok"); });
    window.addEventListener("offline", setNet);
    wired = true;
  }
  setNet();
  draw();
}
