/**
 * db.js — a small promise-based IndexedDB wrapper.
 *
 * The MES stores everything locally so the shop floor keeps working with no
 * network: drums, winding runs, resin-fill logs, generated labels, and an
 * append-only OUTBOX of events waiting to sync to the data platform.
 *
 * No dependencies — raw IndexedDB, wrapped so calls read like async/await.
 */

const DB_NAME = "shopfloor-mes";
const DB_VERSION = 1;
export const STORES = ["drums", "runs", "resin", "labels", "outbox"];

let _db = null;

/** open (and migrate) the database once */
export function open() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("drums")) db.createObjectStore("drums", { keyPath: "id" });
      if (!db.objectStoreNames.contains("runs")) db.createObjectStore("runs", { keyPath: "id", autoIncrement: true });
      if (!db.objectStoreNames.contains("resin")) db.createObjectStore("resin", { keyPath: "id", autoIncrement: true });
      if (!db.objectStoreNames.contains("labels")) db.createObjectStore("labels", { keyPath: "serial" });
      if (!db.objectStoreNames.contains("outbox")) {
        const os = db.createObjectStore("outbox", { keyPath: "id", autoIncrement: true });
        os.createIndex("status", "status", { unique: false });
      }
    };
    req.onsuccess = () => { _db = req.result; resolve(_db); };
    req.onerror = () => reject(req.error);
  });
}

function tx(store, mode) {
  return _db.transaction(store, mode).objectStore(store);
}
const done = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });

export async function put(store, value) { await open(); return done(tx(store, "readwrite").put(value)); }
export async function add(store, value) { await open(); return done(tx(store, "readwrite").add(value)); }
export async function get(store, key) { await open(); return done(tx(store, "readonly").get(key)); }
export async function all(store) { await open(); return done(tx(store, "readonly").getAll()); }
export async function del(store, key) { await open(); return done(tx(store, "readwrite").delete(key)); }
export async function clear(store) { await open(); return done(tx(store, "readwrite").clear()); }
export async function count(store) { await open(); return done(tx(store, "readonly").count()); }

/** wipe everything (used by the "reset demo" control) */
export async function reset() {
  await open();
  for (const s of STORES) await clear(s);
}
