# Sahi Daam (صحیح دام)

Check what your actual bag should cost in Lahore, in Urdu or English, before you pay.

A shopper picks an item, types the weight and the price the shop asked, and sees one answer: how many rupees above or below the dated Lahore list this bag is. Around that sit shop comparison, a monthly budget, two scanners, a helper that answers questions, evidence reports and receipts.

## Start it (Windows)

1. Install Node.js 22.18 or newer from https://nodejs.org (one time).
2. Double-click `Start Sahi Daam.cmd`. The first start installs and builds, which needs internet. Later starts do not.
3. Your browser opens http://127.0.0.1:4173. Close the black window to stop.

The same steps by hand:

| Job | Command |
|---|---|
| Install | `npm install` |
| Run while editing | `npm run dev` (http://localhost:5173) |
| Production build | `npm run build` |
| Run the build | `npm start` (http://127.0.0.1:4173) |
| Type check | `npm run typecheck` |
| Unit and server tests | `npm test` |
| Browser tests (uses installed Chrome) | `npm run test:e2e` |
| The same on Firefox and Safari's engine | `npx playwright install firefox webkit`, then set `ALL_BROWSERS=1` |
| Loading speed on a slow phone | `node scripts/measure.mjs` |
| Check live AI | `npm run test:ai` |
| Check or replace the price lists | `npm run import:rates -- data/lahore-rates.csv` |

## Demonstrate it

Settings (top right) → **Try a sample trip**. Three made-up shops, a budget of Rs 30,000 and Rs 29,300 already spent. Everything is marked "Sample" and kept apart from real records.

- **Start over** puts the sample back to the beginning.
- **Jump to checkout** goes to the saved state just before paying (basket Rs 720, Rs 20 over).
- **Leave sample** returns to your own data.

Scripts for presenting are in `docs/DEMO.md`. A printable one-page summary is `docs/summary.html`.

## Without internet

1. Open the app once while the server runs.
2. Settings → **Download now** (about 22 MB: both scanners, sample photos, notices).
3. It now works with no internet, and even with the server stopped, in that same browser.

Not available offline: the street map, opening Google Maps, checking for a newer official list, and live AI.

## Optional live AI

Nothing needs a key. Produce recognition, label reading, barcodes, suggestions, the helper and report wording all run on the device. A key adds a stronger second opinion, and the app asks before each kind of sending.

1. Copy `.env.example` to `.env`.
2. Fill in `AI_PROVIDER` and `AI_API_KEY`. `gemini` and `anthropic` need nothing else. For `openai`, `groq`, `openrouter`, `ollama` or `compatible`, also set a model that reads images.
3. Restart, then run `npm run test:ai`. It checks all four features and prints pass or fail with timings, never the key.

The key stays on the server. `.env` is ignored by Git. Anthropic keys: https://console.anthropic.com. Gemini keys: https://aistudio.google.com.

## Prices

`src/data/official.json` holds three Lahore notices, each row checked against the notice image. See `docs/IMPORTING.md` to update them. The app never fetches prices by itself. "Look for a newer list" only says whether the district has published one.

**These lists are issued daily.** On any day after 23 December 2026 the app labels them as dated references, not current rates.

## Use it on a phone

Browsers allow the camera and location only on `https` or on the same computer. So a phone needs one of these:

- Put the app online (below), or
- run the server with a certificate the phone trusts: set `HOST=0.0.0.0`, `HTTPS_KEY` and `HTTPS_CERT` in `.env`. [mkcert](https://github.com/FiloSottile/mkcert) can make one.

Over plain `http` from a phone, everything except camera, location and offline use still works, and photo upload replaces the camera.

## Put it online

It is one Node process that serves the app and the API.

- **Any Node host** (Render, Railway, Fly, a VPS): build `npm install && npm run build`, start `npm start`, set `HOST=0.0.0.0`. The host supplies `PORT` and https. Add AI keys as the host's secret settings.
- **Static hosts** (Netlify, Cloudflare Pages, GitHub Pages at a domain root): publish `dist`, and serve `app.html` for `/prices`, `/shops`, `/basket` and `/receipts`. Live AI and the newer-list check are then unavailable, and the app says so.

The public map tiles are OpenStreetMap's and are meant for light use. A busy site needs its own tile provider.

## Where things are

| Folder | What |
|---|---|
| `src/core` | Money, comparison, budget, ranking, suggestions and language understanding. No screen code, all unit tested. |
| `src/features` | One file per screen |
| `src/ai` | On-device recognition and the client for the optional server AI |
| `src/i18n/dict.ts` | Every English and Urdu sentence |
| `server` | Static files, AI routes, newer-list check |
| `data` | The price lists as a spreadsheet file |
| `tests`, `e2e` | Unit and browser tests |
| `docs` | Demo script, summary, feature table, test evidence, captures |

The build writes the opening page into `index.html` as ready-made HTML, so it shows before any script has loaded. The other addresses use `app.html`.

## Known limits

- Only Lahore has a price list. Other districts can use manual comparison or an imported file.
- Nearby shops come from OpenStreetMap: 151 shops, bazaars and malls inside the city, no prices. A shop is ranked by price only after you save prices there.
- The on-device produce model knows a small set of common fruit and vegetables and can be wrong, so it always asks you to confirm. A photo can never show whether food is safe.
- Label reading needs a clear, close photo.
- Urdu speech depends on the computer. Microsoft Edge has Urdu voices, Chrome on Windows usually does not. The app says so rather than reading Urdu in an English voice.
- The bending-glass effect works in Chrome and Edge. Elsewhere the controls are solid. It is on by default; Settings → Glass controls can switch it off, or follow the computer’s transparency setting.
- Data stays in this browser. Clearing browser data deletes it.
- The app does not file complaints. It prepares the evidence and opens the official route.

Credits and licences: `public/credits.txt`, also in the app under Settings.
