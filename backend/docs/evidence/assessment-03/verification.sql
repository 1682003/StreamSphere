SELECT filename, applied_at
FROM schema_migrations
ORDER BY filename;

SELECT indexname
FROM pg_indexes
WHERE schemaname='public'
AND indexname IN (
    'idx_processing_jobs_asset_id',
    'idx_playback_sessions_content',
    'idx_playlist_items_content',
    'idx_watch_history_content'
)
ORDER BY indexname;

SELECT conname
FROM pg_constraint
WHERE connamespace='public'::regnamespace
AND conname IN (
    'content_title_nonempty_check',
    'content_category_nonempty_check',
    'media_assets_storage_key_nonempty_check',
    'media_assets_mime_type_nonempty_check',
    'processing_jobs_job_type_nonempty_check',
    'processing_jobs_idempotency_key_nonempty_check',
    'playlists_name_nonempty_check',
    'subscriptions_plan_code_nonempty_check',
    'playback_sessions_expiry_after_start_check'
)
ORDER BY conname;

SELECT trigger_name
FROM information_schema.triggers
WHERE trigger_schema='public'
AND trigger_name IN (
    'trg_content_updated_at',
    'trg_processing_jobs_updated_at',
    'trg_watch_history_updated_at'
)
ORDER BY trigger_name;