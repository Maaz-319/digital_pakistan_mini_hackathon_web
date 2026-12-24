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
1. In a terminal, run `cd submissions/trust-me-bro-sahi-daam/app` then `python3 server.py`. The bundled sample data is in `app/sample-data/`; to rebuild a missing catalog, run `python3 sample-data/seed_catalog.py` from the app directory.
2. Open `http://127.0.0.1:8000/`. No package install or login is needed.
3. Use the **اردو** navigation button to switch the interface to Urdu; choose **English** to switch back. The selection is remembered in this browser.
4. The starting view shows suggested vendors without ranking. Search a grocery (such as **Potato**), a shop (such as **Green Basket Mart**), or an area (such as **Garden Town**) to see matching sellers and, for groceries, their listed product prices.
5. Choose **DC rates** from the navigation, enter a grocery and market quote, then check the Fine/High comparison against its sample reference rate.
6. For a high quote, choose **Report this price to Punjab** to open the official Qeemat price-monitoring portal in a new tab. Its portal requires sign-in; Sahi Daam does not prefill or send a report.
7. Browse the sample grocery reference board below the checker on the **DC rates** page. Official live rates are not connected in this demo.
8. Open **Filters** to show only shops offering home delivery or prioritize closest match, cheapest price, or best rated. Cheapest price applies after searching for a grocery. Open a shop card to view its profile, product prices and contact reveal.
9. Open a sample shop and choose **Give a review** at the bottom of its profile. Submit a 1–5 rating, receipt photo (JPG/PNG/WebP, up to 2 MB), and feedback. The shop's aggregate rating, review count, suggested-vendor order, and **Best rated** results update immediately. A few vendors have single-digit sample review counts, so new ratings can visibly move their averages both up and down.
10. Review records and receipt images are stored in `app/user-data/reviews.sqlite3` (ignored by Git and blocked from static HTTP requests). The demo does not verify purchases or require an account, so review results are illustrative and should not be treated as fraud-resistant.
11. Open **For shops**, save a demo shop profile, and add a grocery price. Return to Bazaar to see it in the shop ranking.

For deployments with persistent storage, set `SAHI_DAAM_REVIEW_DATABASE` to a SQLite file on that storage. The default local review database may be lost on hosts with ephemeral filesystems.

## live deployment (not any)

## Credits
Built for the Digital Pakistan Mini Hackathon. Product, vendor profile and banner photography is from Unsplash; each photographer, photo page and license reference is recorded in `app/sample-data/photo-sources.json`. Interface SVG icons are from Lucide and are bundled locally under `app/assets/icons/`; their ISC and Feather-derived MIT license notices are included alongside them. No external JavaScript libraries or network-loaded fonts are used.
