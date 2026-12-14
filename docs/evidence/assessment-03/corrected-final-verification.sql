SELECT
    (SELECT COUNT(*)
     FROM schema_migrations
     WHERE filename = '002_media_database_hardening.sql') AS migration_002,

    (SELECT COUNT(*)
     FROM pg_indexes
     WHERE schemaname = 'public'
       AND indexname IN (
           'idx_processing_jobs_asset_id',
           'idx_playback_sessions_content',
           'idx_playlist_items_content',
           'idx_watch_history_content'
       )) AS hardening_indexes,

    (SELECT COUNT(*)
     FROM pg_constraint
     WHERE connamespace = 'public'::regnamespace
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
       AND convalidated = TRUE) AS hardening_constraints,

    (SELECT COUNT(*)
     FROM information_schema.triggers
     WHERE trigger_schema = 'public'
       AND trigger_name IN (
           'trg_content_updated_at',
           'trg_processing_jobs_updated_at',
           'trg_watch_history_updated_at'
       )) AS hardening_triggers,

    (SELECT COUNT(*)
     FROM pg_constraint
     WHERE connamespace = 'public'::regnamespace
       AND convalidated = TRUE) AS all_validated_constraints,

    (SELECT COUNT(*) FROM content) AS content_rows,

    (SELECT COUNT(*) FROM schema_migrations) AS migration_records;