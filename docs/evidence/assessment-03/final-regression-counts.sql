SELECT
    (SELECT COUNT(*) FROM content) AS content_rows,
    (SELECT COUNT(*) FROM schema_migrations) AS migrations,
    (SELECT COUNT(*) FROM pg_constraint
     WHERE connamespace='public'::regnamespace
     AND convalidated = TRUE) AS validated_constraints,
    (SELECT COUNT(*) FROM information_schema.triggers
     WHERE trigger_schema='public') AS triggers;