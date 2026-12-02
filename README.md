# ShopFloor MES — Winding · Scan · Traceability Console

An **offline-first manufacturing execution console** for a film-capacitor shop floor — the data-**capture** front end that feeds the pipelines (CapLake, TraceGraph, WindStream). Built in **vanilla JavaScript** to show the browser platform doing real work: a local database, a camera scanner, spreadsheet ingestion, label printing and an offline sync queue, with no framework.

> Live demo on Vercel. Install it to your home screen — it's a PWA and works offline.

---

## What it does

| Tab | What it does | JS on show |
|-----|--------------|------------|
| **Dashboard** | Live counts + recent activity straight from the device store | reactive pub/sub store |
| **Winding Run** | 4-step wizard: validate order/RA → **import the RA BOM from a real .xlsx/.csv** → look up the tension setpoint → record the run | SheetJS parsing, multi-step state machine, form validation |
| **Scan** | Pull up a drum by **camera QR scan**, photo decode, or manual entry, then place it in a grid cell | `getUserMedia` + jsQR frame decoding, progressive enhancement |
| **Inventory** | Searchable drum list from **IndexedDB** | async IndexedDB queries |
| **Labels** | Generate serials and **printable QR labels on canvas**, saved to the device | canvas QR rendering, `window.print` |
| **Sync Outbox** | Every action queues an event locally and flushes to the platform on demand — **offline-first** | online/offline events, append-only outbox, service worker |

Everything persists in **IndexedDB**, so a reload (or a dropped network) loses nothing. The outbox emits the same event types (`DRUM_CREATED`, `WINDING_RUN`, `DRUM_PLACED`, …) that **TraceGraph** folds — this app is where that event stream is born.

## Engineering highlights

- **No framework.** A ~40-line reactive bus (`js/lib/bus.js`) and a hand-written `h()` DOM builder drive the whole UI.
- **Raw IndexedDB**, wrapped into a clean promise API (`js/lib/db.js`) with five object stores and an index.
- **Progressive enhancement.** Camera, QR generation and Excel import come from CDN libs loaded with `defer`; if any is blocked the app detects it, shows a notice, and the rest keeps working.
- **PWA + service worker** (`sw.js`, `manifest.webmanifest`) for installability and offline caching.
- **Real formats.** Order (`\d{8}`) and RA (`####-######-##`) masks, and a BOM parser that finds the header row past the SAP preamble — exactly like the real RA exports.

## Layout

```
shopfloor/
├── index.html                 # shell + CDN libs (qrcode, jsQR, xlsx)
├── sw.js  manifest.webmanifest # PWA
├── css/styles.css
├── js/
│   ├── app.js                 # boot, seed, SW register, router
│   ├── lib/  db.js  bus.js  format.js  qr.js  scan.js  xlsx.js
│   ├── data/ tension.js  seed.js  actions.js
│   └── views/ dashboard.js  winding.js  scanview.js  inventory.js  labels.js  outbox.js
└── test/mes.test.mjs
```

## Run / deploy

```bash
npx serve .                         # local  → http://localhost:3000  (camera needs https)
npm i -g vercel && vercel --prod    # → vishay-shopfloor.vercel.app
```

## License

MIT © Kishorekumar
