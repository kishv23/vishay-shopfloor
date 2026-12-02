/**
 * seed.js — first-run demo data so the console isn't empty.
 * Seeds a few orders, a sample RA BOM (matching the real export columns), and
 * a couple of drums. Runs once; after that the IndexedDB data is authoritative.
 */
import * as db from "../lib/db.js";
import { nowISO } from "../lib/format.js";

export const SAMPLE_ORDERS = [
  { order: "53013115", ra: "1017-094000-01", dept: "PECR", film: "PPZRV 100/8", qty: 20 },
  { order: "53013113", ra: "1018-094007-02", dept: "LVAC", film: "PPZRV 90/10", qty: 25 },
  { order: "53013107", ra: "1019-094014-03", dept: "PECR", film: "PSP 960", qty: 18 },
];

// a sample RA bill-of-materials, columns mirroring the real RA_Files exports
export const SAMPLE_BOM = [
  { component: "80947338", description: "WINDING CORE 9/100", qty: 35, unit: "EA" },
  { component: "80925057", description: "PPZRV- 100,0 / 8", qty: 12.4, unit: "KG" },
  { component: "50055609", description: "PSP-SHEET 960 X 1", qty: 0.08, unit: "KG" },
  { component: "50056706", description: "SOLDER ROD", qty: 0.024, unit: "KG" },
];

export async function seedIfEmpty() {
  const n = await db.count("drums");
  if (n > 0) return false;
  const t = nowISO();
  await db.put("drums", { id: "D101", order: "53013115", ra: "1017-094000-01", dept: "PECR", film: "PPZRV 100/8", type: "Type A", qty: 20, status: "placed", cell: "A1", created: t });
  await db.put("drums", { id: "D102", order: "53013113", ra: "1018-094007-02", dept: "LVAC", film: "PPZRV 90/10", type: "Type B", qty: 25, status: "unplaced", cell: null, created: t });
  return true;
}
