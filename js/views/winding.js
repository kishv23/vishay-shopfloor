/**
 * views/winding.js — the winding-run wizard (the flagship flow).
 *
 * Step 1  identify the order + RA (scan or type, validated to the real formats)
 * Step 2  import the RA bill-of-materials from a real .xlsx/.csv (SheetJS)
 * Step 3  pick film + thickness → tension setpoint is looked up automatically
 * Step 4  confirm → creates a drum and records the run, appending events
 */
import { importBOM } from "../lib/xlsx.js";
import { FILMS, lookupTension } from "../data/tension.js";
import { SAMPLE_BOM } from "../data/seed.js";
import { createDrum, recordRun } from "../data/actions.js";
import { isOrder, isRA, h, mount } from "../lib/format.js";
import { toast } from "../lib/bus.js";

const WINDERS = ["WM-02", "WM-03", "WM-05", "WM-07", "WM-09"];
const state = { step: 1, order: "", ra: "", dept: "PECR", bom: [], film: FILMS[0], thickness: 2.8, tension: null, winder: WINDERS[0], qty: 20 };

function stepper() {
  const labels = ["Order / RA", "BOM import", "Film & tension", "Confirm"];
  return h("div", { class: "stepper" },
    labels.map((l, i) => h("div", { class: "step" + (state.step === i + 1 ? " on" : state.step > i + 1 ? " done" : "") },
      h("span", { class: "step-n" }, state.step > i + 1 ? "✓" : String(i + 1)), h("span", {}, l))));
}

function render() {
  const host = document.getElementById("wizBody");
  host.innerHTML = "";
  host.appendChild(stepper());
  host.appendChild([step1, step2, step3, step4][state.step - 1]());
}

function nav(back, next, nextLabel = "Next →", nextOk = true) {
  return h("div", { class: "wiz-nav" },
    back ? h("button", { class: "btn", onclick: () => { state.step--; render(); } }, "← Back") : h("span", {}),
    next ? h("button", { class: "btn primary", disabled: nextOk ? null : "disabled", onclick: next }, nextLabel) : h("span", {}));
}

function step1() {
  const wrap = h("div", { class: "wiz-step" });
  const orderIn = h("input", { value: state.order, placeholder: "8-digit order e.g. 53013115", oninput: (e) => { state.order = e.target.value; validate(); } });
  const raIn = h("input", { value: state.ra, placeholder: "RA  ####-######-##", oninput: (e) => { state.ra = e.target.value; validate(); } });
  const deptSel = h("select", { onchange: (e) => (state.dept = e.target.value) }, ["PECR", "LVAC"].map((d) => h("option", { value: d, selected: state.dept === d ? "selected" : null }, d)));
  const msg = h("div", { class: "tiny" }, "");
  function validate() {
    const ok = isOrder(state.order) && isRA(state.ra);
    msg.innerHTML = ok ? '<span style="color:var(--ok)">✓ formats valid</span>'
      : `<span style="color:var(--warn)">${isOrder(state.order) ? "" : "order must be 8 digits. "}${isRA(state.ra) ? "" : "RA must be ####-######-##"}</span>`;
    nextBtn.disabled = ok ? null : "disabled";
  }
  const nextBtn = h("button", { class: "btn primary", disabled: "disabled", onclick: () => { state.step = 2; render(); } }, "Next →");
  wrap.append(
    h("p", { class: "lead" }, "Scan the job sheet or enter the order and RA. Formats are validated against the real shop-floor masks."),
    h("div", { class: "field" }, h("label", {}, "Order number"), orderIn),
    h("div", { class: "field" }, h("label", {}, "RA number"), raIn),
    h("div", { class: "field" }, h("label", {}, "Department"), deptSel),
    msg,
    h("div", { class: "wiz-nav" }, h("span", {}), nextBtn));
  setTimeout(validate, 0);
  return wrap;
}

function step2() {
  const wrap = h("div", { class: "wiz-step" });
  const list = h("div", { class: "bom-list" });
  function drawBom() {
    list.innerHTML = "";
    if (!state.bom.length) { list.appendChild(h("span", { class: "tiny" }, "No BOM loaded yet.")); return; }
    list.appendChild(h("div", { class: "bom-row head" }, h("span", {}, "Component"), h("span", {}, "Description"), h("span", { class: "num" }, "Qty"), h("span", {}, "Unit")));
    state.bom.forEach((b) => list.appendChild(h("div", { class: "bom-row" },
      h("span", { class: "mono" }, b.component), h("span", {}, b.description), h("span", { class: "num mono" }, String(b.qty)), h("span", {}, b.unit))));
  }
  const fileIn = h("input", { type: "file", accept: ".xlsx,.xls,.csv", style: "display:none", onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { state.bom = await importBOM(f); toast(`Imported ${state.bom.length} components from ${f.name}`, "ok"); drawBom(); }
    catch (err) { toast("Import failed: " + err.message, "warn"); }
  }});
  wrap.append(
    h("p", { class: "lead" }, "Import the RA bill-of-materials from the SAP export (.xlsx/.csv). The parser finds the header row even past the preamble, exactly like the real RA files."),
    h("div", { class: "wiz-actions" },
      h("button", { class: "btn", onclick: () => fileIn.click() }, "⬆ Import .xlsx / .csv"),
      h("button", { class: "btn", onclick: () => { state.bom = SAMPLE_BOM.slice(); drawBom(); toast("Loaded sample BOM", "info"); } }, "Use sample BOM")),
    fileIn, list,
    nav(true, () => { state.step = 3; render(); }));
  drawBom();
  return wrap;
}

function step3() {
  const wrap = h("div", { class: "wiz-step" });
  const out = h("div", { class: "tension-out" });
  function recalc() {
    const t = lookupTension(state.film, state.thickness);
    state.tension = t ? t.tension_cN : null;
    out.innerHTML = t
      ? `<div class="big">${t.tension_cN} <span>cN</span></div><div class="tiny">max speed ${t.speed_max} m/min · ${t.film} @ ${t.thickness_um} µm</div>`
      : '<span style="color:var(--warn)">No setpoint for this combination</span>';
  }
  const filmSel = h("select", { onchange: (e) => { state.film = e.target.value; recalc(); } }, FILMS.map((f) => h("option", { value: f, selected: state.film === f ? "selected" : null }, f)));
  const thkSel = h("select", { onchange: (e) => { state.thickness = Number(e.target.value); recalc(); } }, [2.8, 3.1, 3.5].map((t) => h("option", { value: t, selected: state.thickness === t ? "selected" : null }, t + " µm")));
  const windSel = h("select", { onchange: (e) => (state.winder = e.target.value) }, WINDERS.map((w) => h("option", { value: w, selected: state.winder === w ? "selected" : null }, w)));
  wrap.append(
    h("p", { class: "lead" }, "Choose the film and thickness — the correct web tension is looked up from the winding-settings table so the reel can't run at the wrong tension."),
    h("div", { class: "grid2" },
      h("div", { class: "field" }, h("label", {}, "Film"), filmSel),
      h("div", { class: "field" }, h("label", {}, "Thickness"), thkSel),
      h("div", { class: "field" }, h("label", {}, "Winder"), windSel),
      h("div", { class: "field" }, h("label", {}, "Quantity"), h("input", { type: "number", value: state.qty, oninput: (e) => (state.qty = Number(e.target.value)) }))),
    h("div", { class: "card inner" }, h("div", { class: "tiny" }, "Tension setpoint"), out),
    nav(true, () => { state.step = 4; render(); }));
  recalc();
  return wrap;
}

function step4() {
  const wrap = h("div", { class: "wiz-step" });
  const drumId = "D" + Math.floor(100 + Math.random() * 900);
  wrap.append(
    h("p", { class: "lead" }, "Review and confirm. This creates the drum and records the winding run, appending DRUM_CREATED and WINDING_RUN events to the sync outbox."),
    h("div", { class: "review" },
      review("New drum", drumId),
      review("Order · RA", `${state.order} · ${state.ra}`),
      review("Dept", state.dept),
      review("Film", `${state.film} @ ${state.thickness} µm`),
      review("Tension", state.tension ? state.tension + " cN" : "—"),
      review("Winder", state.winder),
      review("Qty", String(state.qty)),
      review("BOM lines", String(state.bom.length))),
    h("div", { class: "wiz-nav" },
      h("button", { class: "btn", onclick: () => { state.step = 3; render(); } }, "← Back"),
      h("button", { class: "btn primary", onclick: async () => {
        await createDrum({ id: drumId, order: state.order, ra: state.ra, dept: state.dept, film: state.film, type: "Type A", qty: state.qty });
        await recordRun({ drum: drumId, winder: state.winder, film: state.film, tension: state.tension, bom: state.bom.length });
        toast(`Winding run recorded for ${drumId}`, "ok");
        Object.assign(state, { step: 1, order: "", ra: "", bom: [] });
        render();
      } }, "✓ Confirm & record run")));
  return wrap;
}
const review = (k, v) => h("div", { class: "rev" }, h("span", {}, k), h("b", { class: "mono" }, v));

export function renderWinding() { state.step = 1; render(); }
