/** format.js — formatting, validation and DOM helpers. */
export const fmt = (n, d = 0) =>
  Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

export const nowISO = () => new Date().toISOString();
export const timeago = (ts) => {
  const s = (Date.now() - new Date(ts).getTime()) / 1000;
  if (s < 60) return Math.round(s) + "s";
  if (s < 3600) return Math.round(s / 60) + "m";
  if (s < 86400) return Math.round(s / 3600) + "h";
  return Math.round(s / 86400) + "d";
};

// field validators mirroring the real shop-floor formats
export const isOrder = (v) => /^\d{8}$/.test(String(v || "").trim());           // 8 digits
export const isRA = (v) => /^\d{4}-\d{6}-\d{2}$/.test(String(v || "").trim());  // ####-######-##
export const digits = (v) => String(v || "").replace(/[^0-9]/g, "");

export function mount(id, node) {
  const el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = "";
  el.appendChild(node);
}

export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in attrs) {
    if (k === "class") e.className = attrs[k];
    else if (k === "html") e.innerHTML = attrs[k];
    else if (k.startsWith("on") && typeof attrs[k] === "function") e.addEventListener(k.slice(2), attrs[k]);
    else e.setAttribute(k, attrs[k]);
  }
  kids.flat().forEach((c) => c != null && e.append(c.nodeType ? c : document.createTextNode(c)));
  return e;
}
