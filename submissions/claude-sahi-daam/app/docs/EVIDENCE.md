# What was tested, and how

Everything here was run on the owner's laptop (Windows 11, Intel i5-6200U, 8 GB) on 23 and 24 December 2026, against the production build and its own server. Phone sizes are emulated in Chrome. No physical phone was used.

## Commands

| Command | Covers | Result |
|---|---|---|
| `npm run typecheck` | Types across app, server, tests | Clean |
| `npm test` | Money, dates, comparison, ranking, budget, language, storage, helper, server, missing translations | 77 passed |
| `npm run test:e2e` | The full journey, failures, accessibility, layout, controls, first seconds | 48 passed (38 laptop, 10 phone), 1 skipped on purpose: the keyboard journey is for laptops |
| `npm run build` | Production build and ready-made opening page | Clean |
| `npm run test:ai` | Live AI | **Not run: no key on this computer** |

There is no separate lint command. TypeScript's strict checks fill that role.

## What the browser tests do

- **The judge scenario, start to finish**: compare shops, leave for Maps and return, read the tea label, recognise the tomatoes, Rs 120 against Rs 90, basket Rs 720, Rs 20 over, change language, ask in Urdu, save a report with a covered photo, open the exported file, correct the price to 690, cancel once, confirm twice quickly, and find exactly one new receipt: Rs 29,990 spent and Rs 10 left. The test also asserts that **no request left the computer**.
- **Failures**: blurred and wrong photos, renamed files, unreadable date, blocked, missing and busy camera, refused location, position outside Lahore, two tabs paying, quick switching between sample and real records, AI timeouts, late answers, invented figures, declined consent, broken imports.
- **Offline**: the server is really switched off. Prices, both scanners, basket, payment and reload are then used, and the app notices when the server returns.
- **Random shopper**: 528 random presses and odd values in both languages. No crash allowed.
- **Accessibility**: automated WCAG 2.2 A and AA audit of 15 screens in both languages, on laptop and phone. No sideways scrolling at 320, 360, 390, 768, 844 (landscape), 1366 and 1440 px. 200% zoom in Urdu. A price checked by keyboard only.

## Problems these tests found, now fixed

1. "Ask about this price" crashed when opened from a real price slip.
2. A shop typed in by the shopper was given made-up map coordinates.
3. Switching between sample and real records could collide with a save in progress.
4. The glass control only bent its own shadow. It now bends the page behind it.
5. Pressing "Use my location" again could reuse a position up to five minutes old.
6. "No internet" was not shown on Wi-Fi without internet.
7. Reloading after paying offered to pay for an empty basket.
8. The opening took 4.8 s to appear on a slow phone. It now takes about 1.5 s.
9. On phones 320 px wide, the menu lay over the portrait.
10. Report photos could not be saved in Safari's private windows.

## Loading speed

`node scripts/measure.mjs`: 390 × 844, 1.6 Mbps, 150 ms delay, processor slowed 4 times, first visit, nothing saved.

| Page | Main content visible | Layout shift | Downloaded | Our target |
|---|---|---|---|---|
| Opening | 1.4 to 1.5 s | 0.001 | 532 KB, including parts loaded afterwards | 2.5 s, 0.1, 1 MB |
| Prices, opened directly | 2.8 s | 0 | 436 KB | slightly over 2.5 s on a first visit |

First script: 118 KB compressed (target 350 KB). Heaviest files: first script 118 KB, Urdu text font 93 KB, Urdu display font 87 KB, scroll effects 41 KB (after the page is idle). Scanner files (22 MB) are fetched only on first use or by choice. The result appears within 0.2 s of typing at 4 times slowdown.

## The glass effect

`node scripts/glass-evidence.mjs` writes `captures/glass-close-up.png` (a ruled line bending inside the rim, beside the same view with the effect off) and `captures/glass-comparison.png` (effect, effect off, and the solid control used with reduced transparency). Scrolling stayed at 60 frames a second with it on.

The glass is on by default. This laptop has Windows transparency effects switched off, so Settings → Glass controls → Automatic would show the solid control here.

## On-device recognition, real results

| Input | Result | Time |
|---|---|---|
| Tomato, apple, banana, onion, potato photos | All named correctly | about 0.7 s each |
| Blurred photo | "Could not tell", no guess | |
| Tea label under a wrong file name | "Not a fruit or vegetable" | |
| Decayed apple | "Marked or decaying", asks which item | |
| Tea label | Every field correct, barcode included | about 2 s after the first load |
| Tea label with smudged date | End date left empty | |

These are clean studio photos. Photos from a dark stall will do worse, which is why the shopper always confirms.

## Not verified

- **Live cloud AI.** Built for Anthropic, Gemini and compatible services. Tested only against a stand-in.
- **Real phones**, a real phone camera, a real microphone and a real Urdu voice.
- **PERA's complaint page** did not open from this network, so the app shows its link with exactly that warning.
- **Real Safari on a Mac or iPhone.** Its engine passed (next table), but that is not the same as the device.

## Browsers

| Browser | Tested | Result |
|---|---|---|
| Chrome | Everything | Passed |
| Firefox | Full journey, first seconds | 9 passed. The bending glass is skipped there on purpose: it gets the solid control |
| WebKit (Safari's engine) | Full journey, first seconds | 9 passed, same exception. This found that Safari can refuse to store photo files, so they are now stored as raw bytes |
| Edge | Not run separately. It uses Chrome's engine | |

## Design skills used, and one thing each changed

| Skill | Change |
|---|---|
| `design-taste-frontend` | One dominant idea per page: a real photograph and its own colour, with paper slips for every figure |
| `impeccable` (critique, done in one pass without helper agents) | Three main flaws fixed: text showing through the floating control, two identical "Now / After" pairs, and the total scrolling away from the suggestions |
| `emil:animate`, `emil:animation-performance` | The opening entrance moved from script to CSS, so it stays smooth while the app loads |
| `ui-ux-pro-max` | "Focus not obscured": the page now keeps clear of the floating control when tabbing |
| `claude-api` | Shape and settings of the optional Anthropic connection |

## Main packages, and why

React and Vite (app), Motion (springs, shared movement), GSAP with ScrollTrigger (opening page scroll), liquid-glass-react (language and Scan / Ask / Basket controls), Leaflet (map), idb (records on the device), Tesseract.js, zxing-wasm and onnxruntime-web (recognition), zod (checking data), Playwright and axe (tests).

## Second design round, 24 December 2026

- Every page has its own photograph, colour and moving effect: birds, falling leaves, spice dust, traffic lights, street lamps, chandeliers. All of it is off with reduced motion.
- Text arrives word by word, never letter by letter, because Urdu letters join.
- The portrait is the 1945 studio photograph from Wikimedia Commons (public domain). Only its colour tone was changed.
- **Fixed: the plus on Prices did not fill the basket.** It only marked items for comparing shops. It now adds them. The list price is shown, and labelled as such, until the shop's price is typed.
- Smoothness on this laptop while scrolling: about 42 to 47 frames a second on the homepage and 50 to 52 on Prices and Shops. The glass stops bending during a scroll and starts again after it.
- **Fixed: pictures missing after the laptop restarts.** The offline copy did not hold the page photos. It now holds them and the voice message, checked by switching the server off.
- The voice message is the team's own recording (`src/audio/quaid.mp3`). It starts only when pressed. While it plays, an illustration supplied by the team replaces the portrait and is labelled as an illustration.
- The recording is packed into the app's code, because Internet Download Manager seized it when it was sent as a sound file.
