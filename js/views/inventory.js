/** views/inventory.js — IndexedDB-backed drum inventory with search + place. */
import * as db from "../lib/db.js";
import { on } from "../lib/bus.js";
import { placeDrum } from "../data/actions.js";
import { h, mount, timeago } from "../lib/format.js";

let query = "";
let wired = false;

async function draw() {
  let drums = await db.all("drums");
  if (query) {
    const q = query.toLowerCase();
    drums = drums.filter((d) => [d.id, d.order, d.ra, d.film, d.dept].some((x) => String(x || "").toLowerCase().includes(q)));
  }
  drums.sort((a, b) => new Date(b.created) - new Date(a.created));

  const table = h("table", {},
    h("tr", {}, h("th", {}, "Drum"), h("th", {}, "Order · RA"), h("th", {}, "Dept"), h("th", {}, "Film"), h("th", { class: "num" }, "Qty"), h("th", {}, "Status"), h("th", {}, "Age"), h("th", {}, "")),
    drums.map((d) => h("tr", {},
      h("td", { class: "mono" }, d.id),
      h("td", { class: "mono tiny" }, `${d.order} · ${d.ra}`),
      h("td", {}, d.dept),
      h("td", {}, d.film),
      h("td", { class: "num" }, String(d.qty)),
      h("td", {}, h("span", { class: "tag " + (d.status === "placed" ? "t-ok" : "t-warn") }, d.status + (d.cell ? " " + d.cell : ""))),
      h("td", { class: "tiny" }, timeago(d.created)),
      h("td", {}, d.status === "placed" ? "" : h("button", { class: "btn sm", onclick: async () => { await placeDrum(d.id, nextFreeCell(drums)); draw(); } }, "Place")))));
  mount("invTable", drums.length ? table : h("div", { class: "tiny" }, "No drums match."));
  document.getElementById("invCount").textContent = drums.length + " drums";
}

function nextFreeCell(drums) {
  const used = new Set(drums.filter((d) => d.cell).map((d) => d.cell));
  for (const r of "ABCD") for (let c = 1; c <= 3; c++) { const cell = r + c; if (!used.has(cell)) return cell; }
  return "A1";
}

export function renderInventory() {
  if (!wired) {
    const s = document.getElementById("invSearch");
    s.oninput = (e) => { query = e.target.value; draw(); };
    ["drums:changed"].forEach((t) => on(t, draw));
    wired = true;
  }
  draw();
}
