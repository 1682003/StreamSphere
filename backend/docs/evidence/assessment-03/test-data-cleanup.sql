SELECT
    (SELECT COUNT(*) FROM content WHERE title LIKE '%__DB_TEST__%') AS test_titles,
    (SELECT COUNT(*) FROM content) AS content_rows,
    (SELECT COUNT(*) FROM schema_migrations) AS migration_records;