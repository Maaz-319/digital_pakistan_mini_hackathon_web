# Asaan Dukan

**Ecommerce for simple people.** *Seedha banane wale se.* A phone-first marketplace with two sides: artisans, home makers and farmers list what they make or grow, and resellers sell it in their own Shopify stores. Buyers can also order directly. It runs on Packiy.

## The problem

- Middlemen set the price, and the maker does not see what the buyer pays.
- Selling online means writing English listings, and handling payments, shipping and several dashboards.
- Many makers have only a phone and are more comfortable speaking Urdu than typing English.
- People who could sell this work abroad have no simple way to find makers, list products and pass orders on.

## The solution

| Who | What Asaan Dukan does |
|---|---|
| **Artisan** | Opens a shop with a phone number and PIN. A few words in Urdu, Roman Urdu or English become an English listing, written on screen as the AI writes it, with up to six photos. Sets what they earn; the buyer's price is that plus Packiy's 4.5%. Ships paid orders from one list. An assistant answers questions and prepares changes, which the maker confirms. It can also be called from the button in the corner of every page |
| **Farmer** | Same shop, with a crops category sold by kilo, 40 kg or dozen. Sees today's mandi rate for the crop while setting the price |
| **Reseller** | Connects a Shopify store, picks products and adds them to it, with a calculator for the selling price. Shopify orders come in, the reseller adds a shipping label and pays, the maker ships, and tracking goes back to Shopify. Can also order for a customer directly |
| **Buyer** | Buys from the public shop and follows the order by link |

Every screen works in English, Roman Urdu and Urdu (right to left), on phone and desktop. The look follows the [GoCart](https://github.com/GreatStackDev/gocart) template (MIT, licence in `web/public/licenses/gocart.txt`), rebuilt on real data with [Animate UI](https://animate-ui.com/docs/primitives) primitives. It respects the reduced-motion setting.

## Architecture

```
Browser -> web (React + Animate UI, nginx :3100) -> middleware (FastAPI :8200) -> Packiy (FastAPI :8000) -> PostgreSQL, Redis
                                                       |-> OpenAI/Claude (optional) |-> Packiy's Shopify connector -> Shopify, or the practice store
```

Packiy and its connector are used unmodified. The middleware hides Packiy's roles:

| Packiy role | In Asaan Dukan |
|---|---|
| Vendor | One hidden account per artisan |
| Reseller | One hidden account per reseller, plus one shared account that places public shop orders |
| Admin | One account that approves, quotes shipping and confirms payment |

The middleware stores only accounts, logins, order links, labels and chat, in SQLite.

## Run

Needs Docker and Python. From this folder:

```
python setup.py
docker compose up -d --build
```

Open http://localhost:3100. API docs are at http://localhost:8200/api/docs.

Add sample accounts (invented people and drawn pictures):

```
docker compose exec -T middleware python - < demo/seed.py                      # bash
Get-Content demo/seed.py -Raw | docker compose exec -T middleware python -     # PowerShell
```

Add real products to look at (54, in nine shops, one per category):

```
docker compose exec -T middleware python - < demo/stores.py
```

These are read from the public product feeds of four Pakistani Shopify stores (Polly & Other Stories, Habitt, Khussa Master, Fresh Basket). Resellers can list every one of them. Every product page names and links the store its photo and brand belong to. The photos and brands are theirs: replace these products, or ask the stores, before selling for real.

| Sample login | Phone | PIN |
|---|---|---|
| Artisan (four, ending 1 to 4) | `0300 0000001` | `123456` |
| Reseller | `0300 0000005` | `123456` |
| Category shops (nine) | `0300 0000111` to `0300 0000119` | `123456` |

**Packiy's source** is read from `../../packiy/backend` and `../../connectors/services/shopify`. To run elsewhere, copy both folders and set `PACKIY_BACKEND_PATH` and `CONNECTOR_SHOPIFY_PATH` in `.env`.

**AI:** run `bash set-ai-key.sh` and paste an OpenAI or Anthropic API key (it stays hidden), or put it in `.env` as `OPENAI_API_KEY` (uses `gpt-6.1-terra`) or `ANTHROPIC_API_KEY` (uses `claude-opus-5-6`) and run `docker compose up -d`. There is no daily limit by default. On a public site, set `AI_DAILY_PER_USER` and `AI_DAILY_TOTAL`, or a budget at the provider, because anyone can open an account and use your credit. Notes and chat text (not photos) are then sent to OpenAI or Anthropic, whichever key is set. Buyer names and addresses are not. `claude-opus-5-6` needs 30-day data retention. Without a key, a simple built-in helper is used and the screen says so.

**Speaking instead of typing:** with an OpenAI key, the microphone buttons send the recording to OpenAI (`gpt-transcribe`, under half a US cent a minute). Without one, the browser's own dictation is used where it exists.

**Mandi rates:** daily wholesale prices for eight Punjab cities, read from the Punjab government's [AMIS](http://www.amis.pk/) every three hours and kept in SQLite, so the last prices still show when AMIS is down. The page names the source and the date. The change since the last rate appears once two days have been collected.

**Voice calls:** with an OpenAI key, people can talk to the assistant from the button in the bottom right corner: artisans and resellers on all their pages, and anyone on the front page, without an account. Artisans get shop facts and cards to confirm, resellers can have products listed on their Shopify store, stock updated and new orders fetched, and visitors get product search and mandi rates. Listing happens only after the reseller hears what will be listed and says yes, which the server checks. Paying, cancelling and every artisan change need a press on a card. It uses `gpt-live-1.2`, at about 5 US cents a minute. Sound goes between the browser and OpenAI. The server starts each call, runs the tools and ends it on time, and the browser cannot change the session. The voice also only proposes changes. There is no daily limit by default: a call ends after 60 seconds of silence, or after an hour. To set limits in seconds: `VOICE_CALL_SECONDS`, `VOICE_DAILY_PER_USER`, `VOICE_DAILY_TOTAL`. `VOICE_NAME` picks the voice. The microphone needs HTTPS or localhost.

The animated helper uses two [React Bits](https://reactbits.dev) components (Signal Orb, Thought Line). Their licence is in `web/src/reactbits/LICENSE.md`.

## Shopify

**Practice store.** Works straight away, with no Shopify account. It is a small stand-in that answers the Shopify API calls Packiy's connector makes, so the connector's real code runs. It is not Shopify, and says so on every page.

**A real store:**

1. Create an app in Shopify's Dev Dashboard. Add `https://dukan.pucit.app/api/shopify/callback` as an allowed redirect URL (`http://localhost:3100/api/shopify/callback` when running locally).
2. Request Protected Customer Data access, levels 1 and 2. Reading orders and sending tracking need it.
3. Put the app's key and secret in `.env` as `SHOPIFY_API_KEY` and `SHOPIFY_API_SECRET`, then run `docker compose up -d`.
4. Log in as a reseller, open **Shopify**, enter the store address and connect.

A real test store has been connected on the live site, and adding a product and updating stock worked. An order, its label and its tracking have **not** been tested on a real store yet. Product photos need Asaan Dukan on a public address, set as `PUBLIC_APP_ORIGIN`, because Shopify downloads them.

Limits that come from Packiy's connector:

- Products arrive at the reseller's cost price. The reseller sets the selling price in Shopify. Asaan Dukan updates stock only, so it does not overwrite that price.
- Orders are checked every two minutes or on demand, because Shopify cannot call a computer behind localhost.
- If one Shopify order contains products from several listings, only the first is linked back for tracking.

## Five-minute demo

1. **Reseller:** log in, open **Shopify**, press **Use the practice store**, then **Connect**.
2. **Find**: tick a product, press **Add to Shopify**, try the margin slider, press **Add to my store**.
3. Press **View in store** and buy it as a customer.
4. **Orders**: press **Check for new orders**, upload any PDF or image as the label, press **Simulate payment**.
5. **Artisan** (phone-sized window): log in as the maker of that product, download the label, enter courier and tracking number.
6. Refresh the practice store: the order shows the tracking number.
7. **Add**: add photos, press **Speak** and describe it, watch the listing being written, set a price, save. Switch to Urdu and ask the assistant about stock.

## Deployment (dukan.pucit.app)

Images are built on a PC and copied, so the server never builds and needs no source code. In `~/asaandukan` on the server:

- `docker-compose.yml`, `docker-compose.prod.yml`, `connector-start/`, `demo/` and a server-only `.env`.
- `.env` also sets `COMPOSE_PROJECT_NAME=asaandukan`, `COMPOSE_FILE=docker-compose.yml:docker-compose.prod.yml`, `PUBLIC_APP_ORIGIN=https://dukan.pucit.app`, `COOKIE_SECURE=true` and free ports.
- Caddy serves the domain over HTTPS and forwards to the `web` container on `127.0.0.1:3150`.

To update, build here, then:

```
docker save asaandukan-web asaandukan-middleware asaandukan-packiy asaandukan-shopify | gzip | ssh USER@SERVER docker load
ssh USER@SERVER "cd asaandukan && docker compose up -d --no-build"
```

## Tests

```
docker compose exec middleware python -m pytest tests -q -p no:cacheprovider
```

`test_flow.py` and `test_reseller.py` run against the real Packiy backend and connector, using the practice store, and leave test accounts behind. `test_ai.py`, `test_gpt.py`, `test_voice.py` and `test_mandi.py` use local stand-ins for OpenAI, Claude and AMIS. To reset everything: `docker compose down -v`.

## Before real use

- Set `DEMO_MODE=false`. Demo mode approves every shop and listing, and offers simulated payment. Outside it, approval and payment confirmation are done by an admin in Packiy's own frontend or API, which this stack does not include a screen for.
- Connect a payment provider and a payout process. **No real money moves today.**
- Shipping for direct orders is one flat fee (`SHIPPING_FLAT_PKR`, 3500), not a carrier rate.
- Verify phone numbers by SMS and add PIN recovery.
- Serve over HTTPS with `COOKIE_SECURE=true`.
