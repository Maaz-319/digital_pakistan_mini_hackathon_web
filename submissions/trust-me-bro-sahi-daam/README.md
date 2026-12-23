# Sahi Daam — صحیح دام

## Quaid's principle: Honesty
Sahi Daam puts honesty at the centre of everyday grocery shopping. It compares a shop's listed price with a clearly labelled reference rate, and never presents demo figures as official government data.

## The problem
People buying groceries can have difficulty knowing whether a market price is fair. They may need to visit several shops or rely on word of mouth, and don't always have an easy way to compare prices.

## Our solution
Sahi Daam is a grocery-only marketplace concept for Lahore. Choose a customer or vendor demo role, search 20 groceries, compare shop prices with clearly labelled sample DC rates, and see sellers ranked by sample distance and rating. No device location is needed. A high quote offers a link to the Punjab Qeemat portal; the demo does not submit a complaint.

## Who benefits
Everyday grocery shoppers can make more informed choices. Honest shopkeepers can make their prices visible and build trust with nearby customers.

## How to test it
1. In a terminal, run `cd submissions/trust-me-bro-sahi-daam/app` then `python3 server.py`.
2. Open `http://127.0.0.1:8000/`. No package install or login is needed.
3. Review the sample distances on the seller cards. The nearest sample sellers appear first, with rating used next; no GPS permission or location data is needed.
4. Open **DC rates**, enter a grocery and market quote, then check the Fine/High comparison against its sample reference rate.
5. For a high quote, choose **Report this price to Punjab** to open the official Qeemat price-monitoring portal in a new tab. Its portal requires sign-in; Sahi Daam does not prefill or send a report.
6. Browse the sample grocery reference board on the same page. Official live rates are not connected in this demo.
7. Turn on the **Online delivery** switch, then open a shop card to view its profile, product prices and contact reveal.
8. Open **For shops**, save a demo shop profile, and add a grocery price. Return to Bazaar to see it in the shop ranking.

The separate SQLite sample catalog is in `sample-data/sahi_daam_demo.sqlite3`; its schema and rebuild script are alongside it. From the `app` folder, run `python3 ../sample-data/seed_catalog.py` to regenerate the database. The bundled photos and their photographer/source/license details are listed in `sample-data/photo-sources.json`; from the submission folder, `python3 sample-data/fetch_photos.py` re-downloads them.

The vendor profile and prices entered in **For shops** are stored in browser local storage on that device; a saved shop's entered phone number is revealed only after clicking **View contact number**. Sample vendor contacts are clearly marked placeholders, not real numbers. Vendor photos are representative stock photos and do not depict the fictional sample shops or their named owners. Seller distances are illustrative sample values for demonstrating ranking; they are not measured from the customer or actual travel distances. The four sample vendors, their ratings, distances, all 20 reference prices, and their prices are fictional demo data, not official DC rates. The official Punjab Qeemat link opens its sign-in portal; it does not prefill or submit a report. The role chooser is a demo-only navigation choice, not secure authentication; this demo has no real customer accounts, GPS use, official rate feed, verified reviews, or online ordering service.

## Credits
Built for the Digital Pakistan Mini Hackathon. Product, vendor profile and banner photography is from Unsplash; each photographer, photo page and license reference is recorded in `sample-data/photo-sources.json`. No external JavaScript libraries or network-loaded fonts are used.
