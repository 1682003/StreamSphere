SELECT
    table_name,
    ordinal_position,
    column_name,
    data_type,
    is_nullable,
    column_default,
    character_maximum_length
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN (
      'content',
      'media_assets',
      'processing_jobs',
      'playlists',
      'subscriptions',
      'playback_sessions',
      'playlist_items',
      'watch_history'
  )
ORDER BY table_name, ordinal_position;