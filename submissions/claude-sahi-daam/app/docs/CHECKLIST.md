# Sahi Daam build checklist

Source of truth: `MASTER_PROMPT.txt` (copied unchanged from the owner's file). Re-read it after every context reset.
Status: `[ ]` to do, `[~]` partly done, `[x]` done and checked, `[!]` blocked or limited (reason given).

## 0. Rules that override design choices
- [x] Organizer rule 7: AI is a helper, never the theme or core feature. The app leads with price checking.
- [x] Never invent a Jinnah quotation. Our words are labelled as ours.
- [x] Money comes from the calculation engine only. Every price shows its source and date.
- [x] Sample data is marked at the point of use in both languages and never mixes with real history.
- [x] No complaint is ever transmitted. No merchant is called dishonest.

## 1. Evidence and data
- [x] Real Lahore retail snapshot: vegetables and fruit (23 Dec 2026), DC notification (3 Aug 2026)
- [x] Rates carry authority, URL, district, grade, unit, issue date, status, retrieval date
- [x] CSV/JSON import with validation, duplicate check and atomic replacement
- [x] "Is there a newer official list?" check against the district site
- [x] Quote checked against the National Assembly record; portrait provenance recorded
- [x] Real shops from OpenStreetMap with source date; no price claims attached

## 2. Core engine (unit tested)
- [x] Integer paisa and integer base quantities; half-up rounding once per line
- [x] Localized number input (English and Urdu digits)
- [x] Compare: above, below, equal, dated, no rate, incomparable
- [x] Basket totals, matched coverage, missing prices stay unknown
- [x] Budget by Asia/Karachi month; unset differs from zero
- [x] Shop ranking with weights, reweighting, ties, partial baskets
- [x] Atomic, idempotent checkout; two tabs safe
- [x] Storage failure shows a session-only warning

## 3. Screens
- [x] Opening: portrait, quote, citation, translation, language, voice, action strip, slip
- [x] "Why we built this" with official wording and Urdu translation
- [x] Budget with "Set later"
- [x] Prices: search, three categories, price rows, sources, manual entry, plan marks
- [x] Parchi: weight, quote basis, two totals, signed difference, formula, source
- [x] Show shopkeeper (private details hidden)
- [x] Shops: location opt-in, manual area, pin, map, list, three sorts, reasons
- [x] Google Maps directions, saved first; return prompt "Have you arrived?"
- [x] Basket: add, edit, undo, delete, planned vs actual, running total
- [x] Budget margin with magnified limit and overspend warning
- [x] Scan: produce and package, camera, upload, samples, retake, errors
- [x] Ask: chat, voice, follow-ups, previewed changes, context kept
- [x] Suggestions in the receipt margin with before and after
- [x] Report: draft, photo, redaction, save, reopen, copy, download, print, official route
- [x] Pay to Cashier: review, confirm once, receipt, month history, new trip
- [x] Feedback with skip
- [x] Sample trip: isolated, resettable, shortcut to just before checkout

## 4. AI helpers
- [x] Produce vision: on-device model plus optional live provider
- [x] Package reading: OCR, barcode, field parser plus optional live provider
- [x] Suggestions: engine plus optional live ranking
- [x] Assistant: local bilingual engine plus optional live provider with tools
- [x] Consent before anything leaves the device; honest origin labels
- [x] Stale results rejected; timeouts, retry, cancel; numeric guard on model text
- [x] `npm run test:ai` checks live connectivity
- [!] Live cloud provider verified: not done, because no AI key exists on this computer. Every route was tested against a stand-in provider

## 5. Look, language, access, motion
- [x] Photo-led identity: a real photograph, colour and moving effect for each page, wordmark and mark, tokens, local fonts
- [x] liquid-glass-react: language selector and Scan/Ask/Basket dock, real refraction, solid fallback
- [x] Full Urdu with RTL, bidi isolation, missing-key test
- [~] Voice guidance with stop and repeat; says so when no Urdu voice exists. Speaking into a real microphone and hearing a real Urdu voice were not tested here
- [x] WCAG 2.2 AA: contrast, focus, targets, labels, keyboard, zoom, forced colours
- [x] GSAP editorial sequences, Motion springs, reduced motion

## 6. Reliability
- [x] Service worker, offline rehearsal, launch script
- [x] Initial JS at most 350 KB compressed; first view at most 1 MB; LCP and CLS measured
- [x] Unit, integration, end-to-end and accessibility tests
- [x] English and Urdu captures at the required sizes

## 7. Hand-off
- [x] README, credits, feature table, one-page summary, demo script, known limits
