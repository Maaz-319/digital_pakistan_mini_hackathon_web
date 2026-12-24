-- 0007_mandi.sql
-- Wholesale market prices collected from configured sources. A price is only
-- ever stored together with its source, URL, reporting date and collection
-- timestamp. Nothing is preloaded.

CREATE TABLE mandi_markets (
    id          BIGSERIAL PRIMARY KEY,
    name        TEXT NOT NULL,
    province_id BIGINT NOT NULL REFERENCES provinces(id) ON DELETE RESTRICT,
    district_id BIGINT NOT NULL,
    tehsil_id   BIGINT,
    source_id   BIGINT REFERENCES research_sources(id) ON DELETE SET NULL,
    external_ref TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT mandi_markets_name_check CHECK (btrim(name) <> '' AND length(name) <= 160),
    CONSTRAINT mandi_markets_district_hierarchy_fk
        FOREIGN KEY (district_id, province_id)
        REFERENCES districts (id, province_id) ON DELETE RESTRICT,
    CONSTRAINT mandi_markets_tehsil_hierarchy_fk
        FOREIGN KEY (tehsil_id, district_id)
        REFERENCES tehsils (id, district_id) ON DELETE RESTRICT,
    UNIQUE (district_id, name)
);

CREATE INDEX mandi_markets_province_idx ON mandi_markets (province_id);
CREATE INDEX mandi_markets_tehsil_idx ON mandi_markets (tehsil_id);

CREATE TABLE mandi_prices (
    id                  BIGSERIAL PRIMARY KEY,
    market_id           BIGINT NOT NULL REFERENCES mandi_markets(id) ON DELETE RESTRICT,
    source_id           BIGINT NOT NULL REFERENCES research_sources(id) ON DELETE RESTRICT,
    source_url          TEXT NOT NULL,
    crop_name           TEXT NOT NULL,
    crop_slug           TEXT NOT NULL,
    quality             TEXT,
    unit                TEXT NOT NULL,
    price_min           NUMERIC(12, 2),
    price_max           NUMERIC(12, 2),
    price_modal         NUMERIC(12, 2),
    currency            TEXT NOT NULL DEFAULT 'PKR',
    reported_on         DATE NOT NULL,
    collected_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_verified_at    TIMESTAMPTZ,
    verification_status TEXT NOT NULL DEFAULT 'pending',
    verified_by         BIGINT REFERENCES users(id) ON DELETE SET NULL,
    verified_at         TIMESTAMPTZ,
    raw_record          JSONB,
    dedupe_key          TEXT NOT NULL UNIQUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT mandi_prices_crop_check CHECK (btrim(crop_name) <> ''),
    CONSTRAINT mandi_prices_unit_check CHECK (btrim(unit) <> ''),
    CONSTRAINT mandi_prices_source_url_check CHECK (source_url ~ '^https?://'),
    CONSTRAINT mandi_prices_at_least_one_price CHECK (
        price_min IS NOT NULL OR price_max IS NOT NULL OR price_modal IS NOT NULL
    ),
    CONSTRAINT mandi_prices_positive CHECK (
        (price_min IS NULL OR price_min > 0)
        AND (price_max IS NULL OR price_max > 0)
        AND (price_modal IS NULL OR price_modal > 0)
    ),
    CONSTRAINT mandi_prices_range_check CHECK (
        price_min IS NULL OR price_max IS NULL OR price_min <= price_max
    ),
    CONSTRAINT mandi_prices_verification_check CHECK (
        verification_status IN ('pending', 'verified', 'rejected')
    ),
    CONSTRAINT mandi_prices_verified_consistency CHECK (
        (verification_status = 'verified' AND verified_at IS NOT NULL)
        OR verification_status <> 'verified'
    )
);

CREATE INDEX mandi_prices_crop_date_idx ON mandi_prices (crop_slug, reported_on DESC);
CREATE INDEX mandi_prices_market_date_idx ON mandi_prices (market_id, reported_on DESC);
CREATE INDEX mandi_prices_review_idx ON mandi_prices (verification_status, reported_on DESC);
CREATE INDEX mandi_prices_collected_idx ON mandi_prices (collected_at DESC);

-- Latest verified observation per crop/market/unit. A view, not stored data.
CREATE VIEW mandi_latest_prices AS
SELECT DISTINCT ON (p.crop_slug, p.market_id, p.unit)
    p.*,
    m.name AS market_name,
    m.province_id,
    m.district_id,
    m.tehsil_id,
    pr.name AS province_name,
    d.name AS district_name,
    t.name AS tehsil_name,
    s.name AS source_name,
    s.reliability AS source_reliability
FROM mandi_prices p
JOIN mandi_markets m ON m.id = p.market_id
JOIN provinces pr ON pr.id = m.province_id
JOIN districts d ON d.id = m.district_id
LEFT JOIN tehsils t ON t.id = m.tehsil_id
JOIN research_sources s ON s.id = p.source_id
WHERE p.verification_status = 'verified'
ORDER BY p.crop_slug, p.market_id, p.unit, p.reported_on DESC, p.collected_at DESC;

CREATE TRIGGER mandi_markets_set_updated_at
BEFORE UPDATE ON mandi_markets
FOR EACH ROW EXECUTE FUNCTION hh_set_updated_at();
