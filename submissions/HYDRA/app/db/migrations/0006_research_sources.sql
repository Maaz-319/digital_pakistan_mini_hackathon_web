-- 0006_research_sources.sql
-- Source registry and raw collection records. Sources are configured by an
-- administrator; nothing here is preloaded with fake feeds or articles.

CREATE TABLE research_sources (
    id                 BIGSERIAL PRIMARY KEY,
    key                TEXT NOT NULL UNIQUE,
    name               TEXT NOT NULL,
    description        TEXT,
    source_type        TEXT NOT NULL,
    purpose            TEXT NOT NULL DEFAULT 'both',
    base_url           TEXT NOT NULL,
    config             JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_enabled         BOOLEAN NOT NULL DEFAULT false,
    requires_credentials BOOLEAN NOT NULL DEFAULT false,
    credential_env_var TEXT,
    reliability        TEXT NOT NULL DEFAULT 'other',
    last_checked_at    TIMESTAMPTZ,
    last_success_at    TIMESTAMPTZ,
    last_error         TEXT,
    consecutive_failures INTEGER NOT NULL DEFAULT 0,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT research_sources_key_check CHECK (key ~ '^[a-z0-9][a-z0-9_-]{1,63}$'),
    CONSTRAINT research_sources_type_check CHECK (
        source_type IN ('rss', 'json_api', 'html', 'search_provider', 'manual')
    ),
    CONSTRAINT research_sources_purpose_check CHECK (
        purpose IN ('mandi', 'opportunity', 'both')
    ),
    CONSTRAINT research_sources_reliability_check CHECK (
        reliability IN ('official', 'news', 'marketplace', 'industry', 'research', 'other')
    ),
    CONSTRAINT research_sources_base_url_check CHECK (
        base_url ~ '^https?://'
    )
);

CREATE INDEX research_sources_enabled_idx
    ON research_sources (is_enabled, purpose);

CREATE TABLE collected_articles (
    id             BIGSERIAL PRIMARY KEY,
    source_id      BIGINT REFERENCES research_sources(id) ON DELETE SET NULL,
    job_id         BIGINT REFERENCES research_jobs(id) ON DELETE SET NULL,
    url            TEXT NOT NULL,
    canonical_url  TEXT NOT NULL,
    title          TEXT,
    published_at   TIMESTAMPTZ,
    fetched_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    content_hash   TEXT NOT NULL,
    raw_excerpt    TEXT,
    status         TEXT NOT NULL DEFAULT 'fetched',
    error          TEXT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT collected_articles_status_check CHECK (
        status IN ('fetched', 'extracted', 'rejected', 'duplicate', 'error')
    ),
    CONSTRAINT collected_articles_url_check CHECK (canonical_url ~ '^https?://'),
    UNIQUE (canonical_url, content_hash)
);

CREATE INDEX collected_articles_source_idx ON collected_articles (source_id, fetched_at DESC);
CREATE INDEX collected_articles_job_idx ON collected_articles (job_id);
CREATE INDEX collected_articles_published_idx ON collected_articles (published_at DESC);

CREATE TABLE search_queries (
    id           BIGSERIAL PRIMARY KEY,
    job_id       BIGINT REFERENCES research_jobs(id) ON DELETE CASCADE,
    source_id    BIGINT REFERENCES research_sources(id) ON DELETE SET NULL,
    query        TEXT NOT NULL,
    provider     TEXT,
    status       TEXT NOT NULL DEFAULT 'pending',
    result_count INTEGER NOT NULL DEFAULT 0,
    error        TEXT,
    executed_at  TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT search_queries_status_check CHECK (
        status IN ('pending', 'executed', 'failed', 'skipped')
    )
);

CREATE INDEX search_queries_job_idx ON search_queries (job_id, status);

CREATE TRIGGER research_sources_set_updated_at
BEFORE UPDATE ON research_sources
FOR EACH ROW EXECUTE FUNCTION hh_set_updated_at();
