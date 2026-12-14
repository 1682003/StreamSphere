SELECT
    conname,
    contype,
    convalidated,
    pg_get_constraintdef(oid) AS definition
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
ORDER BY conname;