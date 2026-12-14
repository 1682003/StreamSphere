SELECT
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND indexname IN (
      'idx_processing_jobs_asset_id',
      'idx_playback_sessions_content',
      'idx_playlist_items_content',
      'idx_watch_history_content'
  )
ORDER BY indexname;