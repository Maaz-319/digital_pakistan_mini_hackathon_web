-- 0008_opportunities.sql
-- Documented agricultural investment intelligence. Opportunities are created
-- only by the research engine from collected evidence, never seeded by hand.

CREATE TABLE opportunity_categories (
    id          BIGSERIAL PRIMARY KEY,
    slug        TEXT NOT NULL UNIQUE,
    name        TEXT NOT NULL,
    group_name  TEXT NOT NULL,
    description TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT opportunity_categories_slug_check CHECK (slug ~ '^[a-z0-9-]+$')
);

CREATE TABLE agricultural_projects (
    id           BIGSERIAL PRIMARY KEY,
    title        TEXT NOT NULL,
    agency       TEXT,
    description  TEXT,
    province_id  BIGINT REFERENCES provinces(id) ON DELETE SET NULL,
    district_id  BIGINT,
    source_id    BIGINT REFERENCES research_sources(id) ON DELETE SET NULL,
    source_url   TEXT,
    published_at TIMESTAMPTZ,
    status       TEXT NOT NULL DEFAULT 'announced',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT agricultural_projects_status_check CHECK (
        status IN ('announced', 'active', 'completed', 'historical', 'unknown')
    ),
    CONSTRAINT agricultural_projects_source_url_check CHECK (
        source_url IS NULL OR source_url ~ '^https?://'
    ),
    CONSTRAINT agricultural_projects_district_fk
        FOREIGN KEY (district_id, province_id)
        REFERENCES districts (id, province_id) ON DELETE SET NULL
);

CREATE INDEX agricultural_projects_province_idx ON agricultural_projects (province_id);
CREATE INDEX agricultural_projects_district_idx ON agricultural_projects (district_id);

CREATE TABLE investment_opportunities (
    id              BIGSERIAL PRIMARY KEY,
    title           TEXT NOT NULL,
    summary         TEXT,
    category_id     BIGINT REFERENCES opportunity_categories(id) ON DELETE SET NULL,
    project_id      BIGINT REFERENCES agricultural_projects(id) ON DELETE SET NULL,
    classification  TEXT NOT NULL,
    coverage_level  TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'unverified',
    source_id       BIGINT REFERENCES research_sources(id) ON DELETE SET NULL,
    source_url      TEXT NOT NULL,
    published_at    TIMESTAMPTZ,
    discovered_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_verified_at TIMESTAMPTZ,
    confidence      NUMERIC(3, 2),
    raw_excerpt     TEXT,
    dedupe_hash     TEXT NOT NULL UNIQUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT investment_opportunities_title_check CHECK (btrim(title) <> ''),
    CONSTRAINT investment_opportunities_source_url_check CHECK (source_url ~ '^https?://'),
    CONSTRAINT investment_opportunities_classification_check CHECK (
        classification IN ('active_business', 'official_project', 'announced',
                           'researched', 'historical')
    ),
    CONSTRAINT investment_opportunities_coverage_check CHECK (
        coverage_level IN ('tehsil', 'district', 'province', 'national')
    ),
    CONSTRAINT investment_opportunities_status_check CHECK (
        status IN ('active', 'announced', 'historical', 'unverified')
    ),
    CONSTRAINT investment_opportunities_confidence_check CHECK (
        confidence IS NULL OR (confidence >= 0 AND confidence <= 1)
    )
);

CREATE INDEX investment_opportunities_category_idx
    ON investment_opportunities (category_id);
CREATE INDEX investment_opportunities_published_idx
    ON investment_opportunities (published_at DESC NULLS LAST);
CREATE INDEX investment_opportunities_status_idx
    ON investment_opportunities (status, coverage_level);

CREATE TABLE opportunity_locations (
    id              BIGSERIAL PRIMARY KEY,
    opportunity_id  BIGINT NOT NULL REFERENCES investment_opportunities(id) ON DELETE CASCADE,
    province_id     BIGINT REFERENCES provinces(id) ON DELETE RESTRICT,
    district_id     BIGINT,
    tehsil_id       BIGINT,
    coverage_level  TEXT NOT NULL,
    evidence_text   TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT opportunity_locations_coverage_check CHECK (
        coverage_level IN ('tehsil', 'district', 'province', 'national')
    ),
    CONSTRAINT opportunity_locations_shape_check CHECK (
        (coverage_level = 'tehsil'
            AND tehsil_id IS NOT NULL AND district_id IS NOT NULL AND province_id IS NOT NULL)
        OR (coverage_level = 'district'
            AND tehsil_id IS NULL AND district_id IS NOT NULL AND province_id IS NOT NULL)
        OR (coverage_level = 'province'
            AND tehsil_id IS NULL AND district_id IS NULL AND province_id IS NOT NULL)
        OR (coverage_level = 'national'
            AND tehsil_id IS NULL AND district_id IS NULL)
    ),
    CONSTRAINT opportunity_locations_district_hierarchy_fk
        FOREIGN KEY (district_id, province_id)
        REFERENCES districts (id, province_id) ON DELETE RESTRICT,
    CONSTRAINT opportunity_locations_tehsil_hierarchy_fk
        FOREIGN KEY (tehsil_id, district_id)
        REFERENCES tehsils (id, district_id) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX opportunity_locations_unique
    ON opportunity_locations (
        opportunity_id,
        COALESCE(province_id, 0),
        COALESCE(district_id, 0),
        COALESCE(tehsil_id, 0)
    );
CREATE INDEX opportunity_locations_lookup_idx
    ON opportunity_locations (province_id, district_id, tehsil_id);

CREATE TABLE opportunity_evidence (
    id            BIGSERIAL PRIMARY KEY,
    opportunity_id BIGINT NOT NULL REFERENCES investment_opportunities(id) ON DELETE CASCADE,
    source_id     BIGINT REFERENCES research_sources(id) ON DELETE SET NULL,
    source_url    TEXT NOT NULL,
    title         TEXT,
    published_at  TIMESTAMPTZ,
    collected_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    evidence_type TEXT NOT NULL DEFAULT 'article',
    excerpt       TEXT,
    content_hash  TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT opportunity_evidence_type_check CHECK (
        evidence_type IN ('article', 'official_document', 'advertisement', 'tender',
                          'price_list', 'interview', 'other')
    ),
    CONSTRAINT opportunity_evidence_url_check CHECK (source_url ~ '^https?://')
);

CREATE INDEX opportunity_evidence_opportunity_idx
    ON opportunity_evidence (opportunity_id, collected_at DESC);
CREATE UNIQUE INDEX opportunity_evidence_dedupe_idx
    ON opportunity_evidence (opportunity_id, source_url, content_hash)
    WHERE content_hash IS NOT NULL;

CREATE TABLE verification_records (
    id                    BIGSERIAL PRIMARY KEY,
    opportunity_id        BIGINT NOT NULL REFERENCES investment_opportunities(id) ON DELETE CASCADE,
    verifier_type         TEXT NOT NULL,
    verified_by_user_id   BIGINT REFERENCES users(id) ON DELETE SET NULL,
    status                TEXT NOT NULL,
    notes                 TEXT,
    source_url            TEXT,
    verified_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT verification_records_type_check CHECK (
        verifier_type IN ('system', 'admin')
    ),
    CONSTRAINT verification_records_status_check CHECK (
        status IN ('verified', 'rejected', 'needs_review')
    )
);

CREATE INDEX verification_records_opportunity_idx
    ON verification_records (opportunity_id, verified_at DESC);

CREATE TABLE opportunity_financial_estimates (
    id                BIGSERIAL PRIMARY KEY,
    opportunity_id    BIGINT NOT NULL REFERENCES investment_opportunities(id) ON DELETE CASCADE,
    estimate_type     TEXT NOT NULL,
    amount_min        NUMERIC(16, 2),
    amount_max        NUMERIC(16, 2),
    currency          TEXT NOT NULL DEFAULT 'PKR',
    basis             TEXT NOT NULL,
    source_evidence_id BIGINT REFERENCES opportunity_evidence(id) ON DELETE SET NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT opportunity_financial_estimates_type_check CHECK (
        estimate_type IN ('capital', 'monthly_revenue', 'annual_profit',
                          'payback_months', 'machinery_price', 'operating_cost')
    ),
    CONSTRAINT opportunity_financial_estimates_amount_check CHECK (
        (amount_min IS NOT NULL OR amount_max IS NOT NULL)
        AND (amount_min IS NULL OR amount_min >= 0)
        AND (amount_max IS NULL OR amount_max >= 0)
        AND (amount_min IS NULL OR amount_max IS NULL OR amount_min <= amount_max)
    ),
    CONSTRAINT opportunity_financial_estimates_basis_check CHECK (btrim(basis) <> '')
);

CREATE INDEX opportunity_financial_estimates_opportunity_idx
    ON opportunity_financial_estimates (opportunity_id);

-- Every change to an opportunity is versioned before the row is updated.
CREATE TABLE opportunity_versions (
    id             BIGSERIAL PRIMARY KEY,
    opportunity_id BIGINT NOT NULL REFERENCES investment_opportunities(id) ON DELETE CASCADE,
    snapshot       JSONB NOT NULL,
    changed_fields TEXT[],
    reason         TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX opportunity_versions_opportunity_idx
    ON opportunity_versions (opportunity_id, created_at DESC);

CREATE TRIGGER agricultural_projects_set_updated_at
BEFORE UPDATE ON agricultural_projects
FOR EACH ROW EXECUTE FUNCTION hh_set_updated_at();

CREATE TRIGGER investment_opportunities_set_updated_at
BEFORE UPDATE ON investment_opportunities
FOR EACH ROW EXECUTE FUNCTION hh_set_updated_at();
