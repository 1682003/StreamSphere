SELECT 'media_assets_without_content' AS check_name, COUNT(*) AS violations
FROM media_assets m
LEFT JOIN content c ON c.id = m.content_id
WHERE c.id IS NULL

UNION ALL

SELECT 'processing_jobs_without_asset', COUNT(*)
FROM processing_jobs p
LEFT JOIN media_assets m ON m.id = p.asset_id
WHERE m.id IS NULL

UNION ALL

SELECT 'playlist_items_without_playlist', COUNT(*)
FROM playlist_items pi
LEFT JOIN playlists p ON p.id = pi.playlist_id
WHERE p.id IS NULL

UNION ALL

SELECT 'playlist_items_without_content', COUNT(*)
FROM playlist_items pi
LEFT JOIN content c ON c.id = pi.content_id
WHERE c.id IS NULL

UNION ALL

SELECT 'watch_history_without_content', COUNT(*)
FROM watch_history wh
LEFT JOIN content c ON c.id = wh.content_id
WHERE c.id IS NULL

ORDER BY check_name;