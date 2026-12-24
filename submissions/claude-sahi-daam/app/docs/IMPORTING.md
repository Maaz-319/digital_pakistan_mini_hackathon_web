# Updating the price lists

The lists come from scanned notices on https://lahore.punjab.gov.pk/market_rates. There is no public data feed, so a person copies the rows and checks them.

## The file

Edit `data/lahore-rates.csv` in Excel or Google Sheets and save it as **CSV UTF-8**. One row is one price. JSON works too: a list of objects with the same names.

| Column | Meaning | Example |
|---|---|---|
| `notice_id` | Your short name for the notice, the same on all its rows | `lhr-veg-2026-12-24` |
| `title_en`, `title_ur` | Name of the list | `Retail price list for vegetables` |
| `authority_en`, `authority_ur` | Who issued it | `Market Committee Lahore` |
| `district` | District code | `lahore` |
| `page_url` | The page that lists the notice | `https://lahore.punjab.gov.pk/vegetables-rate-list` |
| `source_url` | The notice itself, https only | |
| `issue_date` | Date printed on the notice, year first | `2026-12-24` |
| `effective_to` | Last valid day, only if the notice states one | blank |
| `cadence` | `daily`, or `until-revised` for a list that stands until replaced | `daily` |
| `retrieved_at` | The day you copied it | `2026-12-24` |
| `product_id`, `variant_id` | Item codes from `src/data/catalog.ts` | `tomato`, `tomato-local` |
| `printed_name` | The Urdu name exactly as printed | `ٹماٹر دیسی` |
| `unit` | Unit printed on the notice | `kg`, `dozen` |
| `grade` | `first`, `second` or blank | `first` |
| `price_rupees` | The **retail** price | `80` |

Use the retail column (پرچون), never the wholesale one (تھوک). Skip a row you cannot read: a missing price is shown as missing, a guessed one would mislead.

## For everyone who uses the app

```
npm run import:rates -- data/lahore-rates.csv
```

This only checks the file and lists what it found. After comparing every row with the notice image:

```
npm run import:rates -- data/lahore-rates.csv --reviewed
npm run build
```

`--reviewed` is your statement that you compared the rows. The old list stays in place if anything in the file is wrong, and the swap happens in one step.

## Only for yourself, inside the app

Prices → **See the source** → **Import a list**. The same checks run, and those prices are marked "Your own import, not verified". They never appear as official.

## What is refused

Unknown items, districts, units or grades; dates that do not exist; prices of zero, below zero or unreasonably high; links that are not https; and two prices for the same item, grade and notice. One bad row stops the whole import, and the message names the row.

Receipts and reports already saved keep the figures they were made with.
