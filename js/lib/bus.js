/**
 * bus.js — a tiny reactive store + pub/sub bus.
 *
 * Views subscribe to topics ("drums:changed", "outbox:changed", "net"); any
 * mutation publishes so the UI stays in sync without a framework.
 */
const listeners = new Map();

export function on(topic, fn) {
  if (!listeners.has(topic)) listeners.set(topic, new Set());
  listeners.get(topic).add(fn);
  return () => listeners.get(topic).delete(fn);
}

export function emit(topic, payload) {
  (listeners.get(topic) || []).forEach((fn) => {
    try { fn(payload); } catch (e) { console.error("bus listener error", e); }
  });
}

/** toast helper — ephemeral status messages */
export function toast(msg, kind = "info") {
  const host = document.getElementById("toasts");
  if (!host) return;
  const t = document.createElement("div");
  t.className = "toast " + kind;
  t.textContent = msg;
  host.appendChild(t);
  requestAnimationFrame(() => t.classList.add("in"));
  setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 300); }, 2600);
}
