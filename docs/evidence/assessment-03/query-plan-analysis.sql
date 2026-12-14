EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT id, title, category, created_at
FROM content
WHERE status = 'published'
ORDER BY created_at DESC
LIMIT 20;

EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT id, content_id, storage_key
FROM media_assets
WHERE content_id = (
    SELECT id FROM content ORDER BY created_at LIMIT 1
);

EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT id, asset_id, status
FROM processing_jobs
WHERE asset_id = (
    SELECT id FROM media_assets ORDER BY created_at LIMIT 1
);

EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT id, content_id, position_seconds
FROM watch_history
WHERE content_id = (
    SELECT id FROM content ORDER BY created_at LIMIT 1
);