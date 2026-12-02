/**
 * xlsx.js — import an RA bill-of-materials from a real .xlsx/.csv export.
 * Wraps SheetJS (loaded from CDN) and normalises to the columns the winding
 * wizard needs, matching the real RA_Files export headers.
 */
export const available = () => typeof window.XLSX !== "undefined";

const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();

/** read a File → array of {component, description, qty, unit} rows */
export async function importBOM(file) {
  if (!available()) throw new Error("Spreadsheet library unavailable");
  const buf = await file.arrayBuffer();
  const wb = window.XLSX.read(buf, { type: "array" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false });

  // locate the header row (real files have a preamble before it)
  const headerIdx = rows.findIndex((r) =>
    r && r.some((c) => /component\s*number/i.test(String(c)) || /object\s*description/i.test(String(c)))
  );
  if (headerIdx < 0) throw new Error("Could not find a component/description header row");

  const headers = rows[headerIdx].map(norm);
  const col = (needle) => headers.findIndex((hh) => hh.includes(needle));
  const ci = col("component number") >= 0 ? col("component number") : col("component");
  const di = col("object description") >= 0 ? col("object description") : col("description");
  const qi = col("comp. qty") >= 0 ? col("comp. qty") : col("qty");
  const ui = col("unit of measure") >= 0 ? col("unit of measure") : col("component unit");

  const out = [];
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r[ci] == null || r[ci] === "") continue;
    out.push({
      component: String(r[ci]).trim(),
      description: di >= 0 ? String(r[di] || "").trim() : "",
      qty: qi >= 0 ? Number(r[qi]) || 0 : 0,
      unit: ui >= 0 ? String(r[ui] || "").trim() : "",
    });
  }
  return out;
}
