# What to test, and what is real

Open http://127.0.0.1:4173. For the sample rows: Settings → **Try a sample trip**.

Status words:
**Working** runs for real on this computer. **Sample data** means the calculation is real but the shops and prices are made up. **Needs a key** is built and tested against a stand-in, but no real provider has answered yet. **Not verified** could not be checked from here.

| Feature | Do this | You should see | Status |
|---|---|---|---|
| Quotation and portrait | Open the first page | "Black-marketing is another curse…", its date, a link to page 6 of the Assembly record, and a note that the photo is not from the speech | Working |
| Two languages | Tap اردو anywhere, even in the middle of a form | Everything turns to Urdu, right to left, and nothing typed is lost | Working |
| Real prices | Prices → search `pyaaz`, `پیاز` or `onion` | Onions with the rate of the dated Lahore list | Working |
| Price slip | Tomatoes, 750 g, type 110 | Rs 82.50 against Rs 60, "+Rs 22.50 more for this bag" and the working | Working |
| Source of a rate | On the slip, **See the source** | Issue date, authority, the printed Urdu name, a copy of the notice and a link to the original | Working |
| Newer list? | **Look for a newer list** | An answer from the district website, or a clear message that it did not reply | Working (needs internet) |
| Shopkeeper view | **Show shopkeeper** | A calm page in both languages without budget or report buttons | Working |
| Nearby shops | Shops → choose an area, or use location | 99 real shops by straight-line distance, with no invented prices | Working |
| Directions | **Open directions** | Google Maps opens with start and destination. Coming back asks once "Have you arrived at the store?" | Working (needs internet) |
| Shop comparison | Sample trip → Lowest total | "Rs 30 less for the same 2 items, 400 m farther". A shop with 1 of 2 items is listed apart | Sample data |
| Basket and budget | **Jump to checkout** | Rs 720, "Rs 20 over budget", Rs 700 left now | Sample data |
| Produce scanner | Scan → a sample photo, your own photo or the camera | Tomato, onion, potato, apple or banana, what shows on the skin, and advice on keeping it | Working, on the device |
| Package scanner | Scan → Package → tea label | Name, 250 g, printed price 620, made and expiry dates, barcode. The smudged label leaves the date empty | Working, on the device |
| Suggestions | Basket, when over budget | Recheck the price, take 625 g, or a cheaper shop, each with the new total | Working, on the device |
| Helper | Ask *Why Rs 30?*, then *What if I buy half a kilo?*, in either language | Rs 120 against Rs 90, then Rs 80 against Rs 60. The basket does not change | Working, on the device |
| Voice | Turn on voice, or tap **Listen** | Spoken text. Without an Urdu voice on the device, the app says so | Working in English here. Urdu needs Edge or a phone |
| Speaking a question | Microphone button in the helper | Your words appear as text you can correct | Not verified with a real microphone |
| Report | A line with a gap → **Report to PERA** | Bilingual text, photo with cover-up, save, copy, download, print. "Saved on this device · Not submitted" | Working |
| Official complaint route | Bottom of the report | The Qeemat Punjab app and the 0800-02345 line printed on the notices. The shopper sends it | Route checked, nothing was ever sent. PERA's page could not be opened from here |
| Paying | **Review and pay** → **Pay to Cashier** → **I paid the cashier** | One receipt, even with a double tap or two open tabs | Working |
| Offline | Settings → **Download now**, then turn Wi-Fi off | Prices, both scanners, basket, helper, payment and receipts still work | Working |
| Live AI: produce, package, suggestions, helper | Add a key, then `npm run test:ai` | Pass or fail with timings for each | Needs a key |

## Where AI is used, and where it is not

| Job | Done by |
|---|---|
| Naming the vegetable, noticing marks | A small image model on the device (TinyCLIP, 9 MB). The shopper confirms |
| Reading the label | Text recognition (Tesseract) and a barcode reader (ZXing) on the device. The shopper confirms |
| Understanding a typed or spoken question | Written rules for English, Urdu and Roman Urdu |
| **Every rupee** | Ordinary arithmetic on the shopper's price and the dated list |
| Optional live AI | Rewords and ranks. An answer containing a figure the app did not supply is thrown away |
