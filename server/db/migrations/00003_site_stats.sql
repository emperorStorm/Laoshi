-- +goose Up
CREATE SCHEMA site_stats;

CREATE TABLE site_stats.daily_visits (
    day date NOT NULL,
    path text NOT NULL,
    visitor_hash text NOT NULL,
    views bigint NOT NULL DEFAULT 1 CHECK (views > 0),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (day, path, visitor_hash)
);
CREATE INDEX daily_visits_day_idx ON site_stats.daily_visits (day);
CREATE INDEX daily_visits_visitor_idx ON site_stats.daily_visits (visitor_hash);

-- +goose Down
DROP SCHEMA site_stats CASCADE;
