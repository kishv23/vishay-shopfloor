/**
 * actions.js — the domain write layer.
 *
 * Every shop-floor action does two things: it updates the local IndexedDB state
 * AND appends an event to the outbox. The outbox is what later syncs to the data
 * platform (the same event types TraceGraph folds). This is the write side of
 * the whole data-engineering story.
 */
import * as db from "../lib/db.js";
import { emit, toast } from "../lib/bus.js";
import { nowISO } from "../lib/format.js";

async function enqueue(type, payload) {
  await db.add("outbox", { type, payload, status: "pending", ts: nowISO() });
  emit("outbox:changed");
}

export async function createDrum(drum) {
  const rec = { status: "unplaced", cell: null, created: nowISO(), ...drum };
  await db.put("drums", rec);
  await enqueue("DRUM_CREATED", { drum: rec.id, order: rec.order, ra: rec.ra, qty: rec.qty });
  emit("drums:changed");
  toast(`Drum ${rec.id} created`, "ok");
  return rec;
}

export async function recordRun(run) {
  const id = await db.add("runs", { ...run, ts: nowISO() });
  await enqueue("WINDING_RUN", { drum: run.drum, winder: run.winder, tension: run.tension, lot: run.film });
  emit("runs:changed");
  return id;
}

export async function placeDrum(drumId, cell) {
  const d = await db.get("drums", drumId);
  if (!d) throw new Error("drum not found: " + drumId);
  d.status = "placed"; d.cell = cell;
  await db.put("drums", d);
  await enqueue("DRUM_PLACED", { drum: drumId, cell });
  emit("drums:changed");
  toast(`${drumId} → cell ${cell}`, "ok");
  return d;
}

export async function logResin(entry) {
  await db.add("resin", { ...entry, ts: nowISO() });
  await enqueue("RESIN_FILL", { drum: entry.drum, kg: entry.kg, batch: entry.batch });
  emit("resin:changed");
  toast("Resin fill logged", "ok");
}

export async function saveLabel(label) {
  await db.put("labels", label);
  await enqueue("SERIAL_PRINTED", { serial: label.serial, drum: label.drum });
  emit("labels:changed");
}

/** flush the outbox — simulated sync to the data platform */
export async function sync() {
  const items = (await db.all("outbox")).filter((e) => e.status === "pending");
  if (!items.length) { toast("Nothing to sync", "info"); return 0; }
  if (!navigator.onLine) { toast("Offline — will sync when back online", "warn"); return 0; }
  // simulate a network round-trip
  await new Promise((r) => setTimeout(r, 500));
  for (const it of items) { it.status = "synced"; it.syncedAt = nowISO(); await db.put("outbox", it); }
  emit("outbox:changed");
  toast(`Synced ${items.length} event${items.length > 1 ? "s" : ""}`, "ok");
  return items.length;
}
