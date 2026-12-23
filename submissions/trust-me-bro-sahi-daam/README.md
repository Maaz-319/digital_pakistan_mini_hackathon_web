# Sahi Daam — صحیح دام

## Quaid's principle: Honesty
Sahi Daam puts honesty at the centre of everyday grocery shopping. It compares a shop's listed price with a clearly labelled reference rate, and never presents demo figures as official government data.

## The problem
People buying groceries can have difficulty knowing whether a market price is fair. They may need to visit several shops or rely on word of mouth, and don't always have an easy way to compare prices.

## Our solution
Sahi Daam is a grocery-only marketplace concept for Lahore. Choose a customer or vendor role, search 20 groceries or 30 local seller profiles by shop, owner, or neighborhood, compare prices with clearly identified reference rates, and browse dynamically ranked seller cards with animated loading states. No device location is needed. A high quote offers a link to the Punjab Qeemat portal; Sahi Daam does not submit a complaint.

## Who benefits
Everyday grocery shoppers can make more informed choices. Honest shopkeepers can make their prices visible and build trust with nearby customers.

## How to test it
1. In a terminal, run `cd submissions/trust-me-bro-sahi-daam/app` then `python3 server.py`.
2. Open `http://127.0.0.1:8000/`. No package install or login is needed.
3. Browse the seller cards, then search a grocery (such as **Potato**), a shop (such as **Green Basket Mart**), or an area (such as **Garden Town**). The 30 seller listings are ranked by illustrative distance and rating; no GPS permission is needed.
4. Open **DC rates**, enter a grocery and market quote, then check the Fine/High comparison against its sample reference rate.
5. For a high quote, choose **Report this price to Punjab** to open the official Qeemat price-monitoring portal in a new tab. Its portal requires sign-in; Sahi Daam does not prefill or send a report.
6. Browse the sample grocery reference board on the same page. Official live rates are not connected in this demo.
7. Turn on the **Home delivery** switch to show only shops offering delivery; results are re-ranked by distance and rating. Shops without delivery can still rank among the top sellers when the switch is off. Open a shop card to view its profile, product prices and contact reveal.
8. Open **For shops**, save a demo shop profile, and add a grocery price. Return to Bazaar to see it in the shop ranking.

The separate SQLite catalog is in `sample-data/sahi_daam_demo.sqlite3`; its schema and rebuild script are alongside it. It contains 20 groceries, 30 seller profiles, and 496 seller price listings; not every shop carries every grocery. From the `app` folder, run `python3 ../sample-data/seed_catalog.py` to regenerate the database. The bundled photos and their photographer/source/license details are listed in `sample-data/photo-sources.json`; from the submission folder, `python3 sample-data/fetch_photos.py` re-downloads them using `curl`.

The vendor profile and prices entered in **For shops** are stored in browser local storage on that device; a saved shop's entered phone number is revealed only after clicking **View contact number**. Vendor contacts in the catalog are placeholders, not real numbers. Vendor photos are representative stock photos and do not depict the fictional seller profiles or their named owners. Seller distances are illustrative values, not measured from the customer or actual travel distances. The 30 seller profiles, their ratings and distances, seller product availability and prices, and all 20 reference rates are illustrative data, not official DC rates. The official Punjab Qeemat link opens its sign-in portal; it does not prefill or submit a report. The role chooser is not secure authentication; this prototype has no real customer accounts, GPS use, official rate feed, verified reviews, or online ordering service.

## Credits
Built for the Digital Pakistan Mini Hackathon. Product, vendor profile and banner photography is from Unsplash; each photographer, photo page and license reference is recorded in `sample-data/photo-sources.json`. No external JavaScript libraries or network-loaded fonts are used.
