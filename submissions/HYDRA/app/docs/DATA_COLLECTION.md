# Data collection

HisaabHub collects agricultural information only from sources an administrator
has registered. Nothing is preloaded, scraped blindly, or invented.

## Source registry

Each source is a row in `research_sources`:

| Field | Meaning |
|---|---|
| `key` | Stable short identifier (`amis-punjab`) |
| `name` | Human label |
| `source_type` | `rss`, `json_api`, `html`, `search_provider`, `manual` |
| `purpose` | `mandi`, `opportunity` or `both` |
| `base_url` | Feed, page, API endpoint or search endpoint |
| `config` | Parser configuration (JSON) |
| `is_enabled` | Whether research may use it |
| `requires_credentials` | Whether an environment variable is required |
| `credential_env_var` | Name of that variable (never the secret itself) |
| `reliability` | `official`, `news`, `marketplace`, `industry`, `research`, `other` |

Sources are added in **System Status → Research sources** or via
`POST /api/admin/sources` (administrator only).

## Supported collectors

### RSS

```json
{
  "sourceType": "rss",
  "baseUrl": "https://example.gov.pk/agriculture/feed.xml",
  "purpose": "opportunity",
  "config": { "maxItems": 30 }
}
```

RSS items provide title, link, publication date and summary. Items without a
usable publication date are stored as collected articles and rejected from
opportunity creation (the date is never guessed).

### JSON API

```json
{
  "sourceType": "json_api",
  "baseUrl": "https://example.org/api/notices",
  "purpose": "opportunity",
  "config": {
    "itemsPath": "data.items",
    "fields": {
      "url": "link",
      "title": "title",
      "publishedAt": "date",
      "summary": "description"
    },
    "maxItems": 50
  }
}
```

`itemsPath` and every field use dot notation. A missing list is reported as a
source error rather than silently producing zero records.

### HTML list page

```json
{
  "sourceType": "html",
  "baseUrl": "https://example.gov.pk/news/",
  "purpose": "opportunity",
  "config": {
    "itemSelector": "article.news-item",
    "titleSelector": "h2 a",
    "linkSelector": "h2 a",
    "dateSelector": "time",
    "dateAttribute": "datetime",
    "summarySelector": "p.summary",
    "maxItems": 30
  }
}
```

Links are resolved against the response URL. Use only sources whose terms
permit automated access.

### Search provider

```ini
SEARCH_PROVIDER=brave
SEARCH_API_KEY=...
# SEARCH_API_ENDPOINT=https://api.search.brave.com/res/v1/web/search
```

A `search_provider` source drives bounded queries over the least recently
covered tehsils. Brave results do not include a verified publication date, so
HisaabHub fetches the result page's own metadata (`article:published_time`,
`datePublished`, `<time datetime>`) before creating an opportunity. If no date
is found, the item is rejected, not dated by approximation.

Only Brave is implemented. Any other provider is reported as unsupported.

## Mandi collection

Mandi sources need a mapping. Three modes are supported.

### 1. JSON API (recommended)

```json
{
  "sourceType": "json_api",
  "purpose": "mandi",
  "baseUrl": "https://example.gov.pk/api/wholesale-prices",
  "config": {
    "mandiMapping": {
      "itemsPath": "data.prices",
      "fields": {
        "crop": "commodity",
        "market": "market_name",
        "district": "district",
        "province": "province",
        "min": "min_price",
        "max": "max_price",
        "modal": "modal_price",
        "unit": "unit",
        "date": "report_date",
        "quality": "grade",
        "url": "source_url",
        "id": "record_id"
      },
      "defaults": {
        "unit": "40 kg",
        "districtId": 128
      }
    }
  }
}
```

### 2. HTML table

```json
{
  "sourceType": "html",
  "purpose": "mandi",
  "baseUrl": "https://example.gov.pk/daily-rates",
  "config": {
    "tableSelector": "table#rates",
    "dateSelector": ".report-date",
    "mandiMapping": {
      "columns": {
        "crop": "Commodity",
        "market": "Market",
        "min": "Minimum",
        "max": "Maximum",
        "modal": "Average",
        "unit": "Unit",
        "date": "Date"
      },
      "defaults": { "districtId": 128, "provinceId": 6 }
    }
  }
}
```

Header names are matched case-insensitively (exact or substring).

### 3. AMIS-style flat cell stream (Punjab)

The AMIS Punjab market pages publish a flat sequence of table cells rather than
labelled rows: a commodity anchor is followed by Graph, Min, Max and modal
price cells on a page that shows an explicit `Dated:` line.

```json
{
  "sourceType": "html",
  "purpose": "mandi",
  "baseUrl": "https://www.amis.pk/.../DistrictCities.aspx?...",
  "config": {
    "htmlMode": "cell_stream",
    "anchorSelector": "a[href*='searchType=0&commodityId=']",
    "priceOffsets": { "min": 2, "max": 3, "modal": 4 },
    "mandiMapping": {
      "defaults": {
        "marketName": "Lahore",
        "provinceId": 6,
        "districtId": 112,
        "unit": "100 kg"
      }
    }
  }
}
```

The collector only creates a record when the anchor is followed by the `Graph`
cell and at least one real price is present. The page must contain an explicit
reporting date; otherwise the whole run fails and nothing is stored. The
defaults pin the observation to one verified market/tehsil, so tehsil evidence is
never reused for another tehsil. Raw rows keep
`raw.extraction = "cell_stream"` for auditing.

The same explicit-date and unit/defaults rules from the other modes apply.

### 4. Free-text article feed

```json
{
  "sourceType": "rss",
  "purpose": "mandi",
  "baseUrl": "https://example.com/mandi-feed.xml",
  "config": {
    "fixedMarket": { "name": "Muridke Mandi", "districtId": 128, "tehsilId": 438 },
    "crops": ["Wheat", "Rice", "Maize"],
    "useArticleDateAsReportDate": false
  }
}
```

Conservatism rules:

- A market must resolve to a district (fixed or named).
- A unit must be present near the number.
- An explicit date must appear in the text. `useArticleDateAsReportDate` is off
  by default; enable it only if you accept the publication date as the
  reporting date.
- No crop vocabulary → no records.

### Verification

Collected mandi prices are stored with `verification_status = 'pending'` and
are **not shown** on the Mandi Rates page. An administrator reviews them in
System Status and verifies or rejects each one. A source can set
`"autoVerify": true` only when it is an official, structured, fully mapped feed.

Every price stores crop, market, unit, min/max/modal, source, source URL,
reporting date, collection timestamp, verification time and the raw record.

Administrators can also approve or reject up to 500 pending prices in one
transaction with
`POST /api/admin/mandi/verify` and body
`{ "ids": [1, 2, 3], "decision": "verified" }` (or `"rejected"`). Only rows
still `pending` are updated; already-reviewed rows are left untouched.

### Latest rates vs. full history

`GET /api/mandi/prices?latest=1` returns the `mandi_latest_prices` view: the
newest verified observation per `(crop, market, unit)`. This is what the Mandi
Rates page requests by default. If `from` or `to` is supplied, or a non-verified
review status is requested, the query uses the full `mandi_prices` table so
administrators can audit history. The response includes `latest: true` when the
view was used. The view is computed in SQL and stores no duplicate data.

### Staleness

The UI compares the reporting date with today. Records older than
`MANDI_STALE_AFTER_HOURS` (default 72) are shown with a stale warning and are
never relabelled as today's price.

### Comparing markets

Comparison is grouped by `(crop, quality, unit, reporting date)`. Observations
that differ in any of those are never compared against each other.

## Opportunity collection

Every collected item goes through:

1. **Date verification** (feed date or page metadata; otherwise rejected).
2. **Agriculture relevance** (category and crop/livestock keywords).
3. **Location attribution** against the imported hierarchy.
4. **Classification** (active business / official project / announced /
   researched / historical).
5. **Dedupe** (canonical URL, content hash, normalized title + location + date).
6. **Storage** with evidence, locations and any sourced financial estimate.

Coverage is logged for each source and each search query, including queries
that returned nothing. The explorer shows exactly which sources were checked.

### Coverage statuses

| Stored status | Shown as |
|---|---|
| `completed` | Research completed |
| `partial` | Research partially completed |
| `no_results` | No relevant opportunity found |
| `source_unavailable` | Source unavailable |
| `pending` | Research pending |

## What HisaabHub never does

- It never invents prices, opportunities, yields, profits or sources.
- It never assigns a generic business idea to a random location.
- It never turns a relative date ("3 days ago") into a publication date.
- It never marks an old announcement as active.
- It never claims to have searched the whole internet: only registered sources
  and executed queries are recorded.
- It never compares prices across incompatible units or qualities.

## Compliance

- Respect each source's terms of service, robots policy and rate limits.
- Prefer official APIs and feeds over scraping.
- Identify the deployment honestly in `RESEARCH_USER_AGENT`, including a
  contact address.
- Keep source URLs and attribution visible in the UI.
- The administrator is responsible for the sources they register.
