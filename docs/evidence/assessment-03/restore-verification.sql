SELECT
    (SELECT COUNT(*) FROM information_schema.tables
     WHERE table_schema='public' AND table_type='BASE TABLE') AS tables,
    (SELECT COUNT(*) FROM content) AS content_rows,
    (SELECT COUNT(*) FROM schema_migrations) AS migration_records;