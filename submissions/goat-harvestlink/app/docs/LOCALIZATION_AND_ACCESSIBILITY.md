# Localization and Accessibility

## 1. Language modes

| Mode | Code | URL | Direction | Audience |
|---|---|---|---|---|
| English | `en` | `/en/...` | ltr | Administrators, processors, technical users |
| Urdu | `ur` | `/ur/...` | **rtl** | Agents and farmers who read Urdu |
| Roman Urdu | `ur-Latn` | `/ur-Latn/...` | ltr | People who speak Urdu and read Latin letters |

`ur-Latn` is the standard language tag for Urdu in Latin script, so browsers and screen readers get a meaningful `lang`. Default is English. On a first visit the browser language is used, then the cookie, then the signed-in profile.

## 2. Implementation

- `src/i18n/routing.ts` defines the locales and the direction map.
- `src/i18n/request.ts` reads the locale from `next/root-params`, validates it and loads the message file. It must accept an explicit `locale` override, because root params are not available inside Server Actions or Route Handlers yet.
- The root layout is `app/[locale]/layout.tsx`. It sets `<html lang dir>` and wraps the application in shadcn's `DirectionProvider`.
- Internal links use `Link`, `redirect` and `useRouter` from `src/i18n/navigation.ts`, never from `next/*`.
- The language switcher keeps the current path and query and saves the choice to the profile.

### Message files

`messages/en.json`, `ur.json`, `ur-Latn.json`, organized by feature, then screen, then element:

```json
{
  "common": { "save": "Save", "estimate": "Estimate", "sample": "Sample" },
  "harvests": { "register": { "title": "Register New Harvest", "quantity": "Available Quantity" } },
  "status": { "shipment": { "in_transit": "In transit" } },
  "errors": { "INSUFFICIENT_QUANTITY": "Only {available} is still available." },
  "reasons": { "BEST_NET": "Best estimated return" }
}
```

Rules:
1. No visible text in components. Lint for literal JSX text.
2. Whole sentences with placeholders. Never join translated fragments, because word order differs.
3. ICU plurals for counts.
4. Database enums map to `status.*` keys. Error and reason codes map to `errors.*` and `reasons.*`.
5. English is the type source, so a missing key is a type error. `scripts/check-messages.ts` compares keys and placeholders across all files, as part of `npm run verify`.
6. Crops and towns carry their three names in the database, because administrators add them.
7. People's names, organization names and notes are user content and are never translated. Render them with `dir="auto"`.

## 3. Numbers, money, units, dates

| Item | Rule | Example (en / ur / ur-Latn) |
|---|---|---|
| Digits | Western digits in all modes, as used in Pakistani trade | 10,000 |
| Grouping | Thousands. "Lakh" grouping is a later option | 482,156 |
| Currency | `Rs` before the number; روپے after it in Urdu | Rs 2,130 / 2,130 روپے / Rs 2,130 |
| Units | kg, maund, tonne | 250 maund / 250 من / 250 mann |
| Dates | Day, month name, year | 23 December 2026 / 23 دسمبر 2026 / 23 December 2026 |
| Phone numbers | Always left to right | `<bdi dir="ltr">` |

Mixed-direction text: wrap numbers with units, vehicle registrations and user names in `<bdi>`. Shared components `Money`, `Quantity` and `DateText` do this once. Roman Urdu uses English formatting for dates, because browsers have no Roman Urdu locale data.

## 4. Tone

- **English:** plain and professional.
- **Urdu:** everyday Pakistani Urdu, as an agent would speak to a farmer. Respectful آپ and verb forms such as کریں and دیکھیں. Prefer خریدار and گودام to rare Persian or Arabic terms, and keep English words people really use (کولڈ اسٹوریج، کوالٹی). Write the sentence in Urdu from its meaning, never word by word from English.
- **Correct Urdu writing:** Urdu letters ی ک ہ ے, never the Arabic ي ك ه. Punctuation ۔ ، ؟ in sentences. A normal space between words (`ہو گئی`, not `ہوگئی`), and one spelling per word across the application. `check-messages.ts` fails on Arabic ي and ك in `ur.json`.
- **Roman Urdu:** consistent spelling. `aa` for long a, `ee` for long i, `oo` for long u, `kh`, `gh`, `ch`, `sh`. Title case for buttons and headings.

## 5. Core glossary

These are the approved words for the interface. Claude writes new Urdu in the same style, and someone on the team reads it once in use (M15).

| English | Urdu | Roman Urdu |
|---|---|---|
| Register New Harvest | نئی فصل درج کریں | Nayi Fasal Darj Karein |
| Available Quantity | دستیاب مقدار | Dastiyab Miqdaar |
| Find Buyers | خریدار تلاش کریں | Khareedar Talaash Karein |
| Dashboard | ڈیش بورڈ | Dashboard |
| Farmers | کسان | Kisaan |
| Harvests | فصلیں | Faslein |
| Buyer Requirements | خریداروں کی مانگ | Khareedaron Ki Maang |
| Matches | مناسب سودے | Munasib Sauday |
| Storage | گودام | Godaam |
| Cold storage | کولڈ اسٹوریج | Cold Storage |
| Vehicles | گاڑیاں | Gaariyan |
| Shipments | مال کی ترسیل | Maal Ki Tarseel |
| Supply network | سپلائی نیٹ ورک | Supply Network |
| Crop | فصل | Fasal |
| Quality grade | کوالٹی | Quality |
| Harvest date | کٹائی کی تاریخ | Kataai Ki Tareekh |
| Village or town | گاؤں یا شہر | Gaaon Ya Shehar |
| Maund (40 kg) | من (40 کلو) | Mann (40 Kilo) |
| Price per maund | فی من قیمت | Fi Mann Qeemat |
| Minimum price (private) | کم سے کم قیمت (خفیہ) | Kam Se Kam Qeemat (Khufia) |
| Estimated net return | اندازاً خالص آمدنی | Andaazan Khaalis Aamdani |
| Amount you would receive | آپ کو ملنے والی رقم | Aap Ko Milne Wali Raqam |
| Transport cost | گاڑی کا کرایہ | Gaari Ka Kiraaya |
| Storage cost | گودام کا خرچ | Godaam Ka Kharch |
| Other costs | باقی خرچے | Baaqi Kharchay |
| Estimate | اندازہ | Andaaza |
| Confirmed | طے شدہ | Tay Shuda |
| Sample data | نمونے کا ڈیٹا | Namoonay Ka Data |
| Farmer accepts | کسان راضی ہے | Kisaan Raazi Hai |
| Farmer declines | کسان راضی نہیں | Kisaan Raazi Nahin |
| Pending | انتظار میں | Intezaar Mein |
| Assigned | گاڑی طے ہو گئی | Gaari Tay Ho Gayi |
| In transit | راستے میں | Raaste Mein |
| Delivered | پہنچ گیا | Pohanch Gaya |
| Cancelled | منسوخ | Mansookh |
| Save | محفوظ کریں | Mehfooz Karein |
| Cancel | واپس | Wapas |
| Search | تلاش کریں | Talaash Karein |
| Potato | آلو | Aaloo |
| Onion | پیاز | Pyaaz |
| Tomato | ٹماٹر | Tamatar |
| Wheat | گندم | Gandum |
| Rice | چاول | Chawal |
| Maize | مکئی | Makai |
| Only {available} is still available | صرف {available} باقی ہے۔ | Sirf {available} Baaqi Hai. |
| The offer has changed. Please check again | پیشکش بدل گئی ہے۔ براہِ کرم دوبارہ دیکھیں۔ | Peshkash Badal Gayi Hai. Barah-e-Karam Dobara Dekhein. |

"Cancel" as a dialog button means "go back" (واپس). Cancelling a sale is منسوخ کریں. Keep these as separate keys.

## 6. RTL checklist

Every P0 screen is checked in Urdu for: navigation on the right, back arrow pointing right, form labels and errors aligned to the right, table column order reversed with numbers still readable, dialogs and sheets opening from the correct edge, dropdown and tooltip alignment, toasts at the inline-end, progress bars filling from the right, badges with mixed Urdu and digits, and charts whose axes stay left to right with Urdu labels.

Charts and the 3D scene do not mirror. A number line and a map have a fixed orientation.

## 7. Farmer-centred use

| Barrier | Response |
|---|---|
| Cannot read | Farmer view is short enough to read aloud, and the consent method records a spoken decision |
| Prefers another language | `farmers.preferred_locale` picks the farmer view language regardless of the agent's own |
| No phone | Phone is optional everywhere |
| Distrust of figures | Every estimate opens into its parts, in rupees |
| Pressure to accept | Accept and decline have equal weight, declining is one tap, and there are no countdowns |
| Agent's own interest | The commission assumption is shown as a cost line, not hidden |

## 8. Accessibility requirements (WCAG 2.2 AA)

- Contrast 4.5:1 for text, 3:1 for controls and graphics.
- Everything works by keyboard, including the 3D page through its list view.
- Focus is visible and never hidden by sticky bars.
- Touch targets at least 44 px (above the 24 px minimum).
- Errors identify the field, describe the fix and are announced.
- Status is never shown by colour alone.
- Layout works at 200% zoom and 360 px width.
- Urdu text is never clipped. Nastaliq rules are in UI_UX_DESIGN_SYSTEM section 3.
- `lang` is set on the page, and on passages in another script.
- Reduced motion respected.
- Every chart has a text or table equivalent.

Automated axe checks run on every P0 page in English and Urdu. Automation finds only part of the problems, so also do one keyboard pass and one screen reader pass (TalkBack or NVDA) in Phase 9.

## 9. Low bandwidth

Server-rendered lists, the Urdu font only in Urdu and cached after the first visit, no images in core flows, 3D and charts loaded on demand, 20 rows per page, and no polling.

## 10. Adding a regional language

Add the code to `routing.ts` and its direction, copy `en.json`, translate, extend the `app_locale` enum in a migration, and add a name column (or move names to a translation table once there are more than four languages). Punjabi in Shahmukhi (`pa-Arab`) and Sindhi (`sd`) are the likely next languages, both right to left.
