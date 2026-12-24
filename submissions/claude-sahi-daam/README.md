# Sahi Daam (صحیح دام)

Know the fair price before you pay.

## Quaid's principle
Honesty in trade and protection of the common citizen. On 11 August 1947 the Quaid told the first Constituent Assembly that "black-marketing is another curse".

What we built differently because of it:
- We compare the exact bag, not a per-kilo headline.
- Every rate shows its date and its source. If there is no listed rate, the app says so and never guesses.
- When a list has two grades we start with the higher rate, so the seller gets the benefit of the doubt.
- The seller can see the slip and correct the price before anyone writes a report.

## The problem
Families in Lahore often cannot tell if a price is fair. The official list is per kilo, in small print, and nobody has it in hand at the shop. People pay more than they should, and an honest shopkeeper has no easy way to show that the price is right.

## Our solution
Pick an item, type the weight and the shop's price, and see the difference for your own bag. The app also reads a photo of the item, answers questions in Urdu, English and Roman Urdu, finds nearby shops, keeps a basket and a monthly budget, and prepares a report for PERA that the shopper sends.

## Who benefits
Shoppers in Lahore, above all families on a fixed monthly budget and people who read Urdu, and honest shopkeepers.

## How to test it
You need Node.js 22.18 or newer. No login, key or account is needed.

1. Open a terminal in the `app` folder.
2. Run `npm install`
3. Run `npm run build`
4. Run `npm start`
5. Open http://127.0.0.1:4173 in Chrome or Edge.

On Windows you can double-click `Start Sahi Daam.cmd` in the `app` folder instead.

What to try:
1. Prices, then Tomatoes. Type 100 as the shop price for 750 g. The slip shows Rs 75 against Rs 60 on the list.
2. Press + on two items and open Basket. Type a high price for one: it turns red and offers Report to PERA. A fair price leads to Pay to Cashier, and the budget and Receipts update.
3. Scan, then choose a sample photo.
4. Ask: "Why this difference?" or "baqi paison mein kitne gram tamatar?"
5. Shops, then Use my live location, or choose an area.
6. Settings, then Try a sample trip. Its shops and prices are made up and marked as samples.

Good to know: the photo check knows tomato, onion, potato, apple and banana, and a photo cannot prove that food is safe. The rates are dated lists copied from the official notices, not a live feed. The app sends no report and moves no money.

## Credits
- Quotation: National Assembly of Pakistan, https://www.na.gov.pk/uploads/1470830141_324.pdf#page=6
- Price lists: https://lahore.punjab.gov.pk/market_rates
- Portrait and photos: Wikimedia Commons. Every author and licence is listed in `app/public/credits.txt`
- The speaking picture is an illustration, and the voice message was added by our team
- Shops and map: OpenStreetMap contributors (ODbL)
- Libraries: React, Vite, Motion, GSAP, liquid-glass-react, Leaflet, idb, zod, Tesseract.js, ZXing, ONNX Runtime Web, TinyCLIP
