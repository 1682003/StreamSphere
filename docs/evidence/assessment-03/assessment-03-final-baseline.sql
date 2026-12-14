SELECT
    (SELECT COUNT(*) FROM content),
    (SELECT COUNT(*) FROM media_assets),
    (SELECT COUNT(*) FROM processing_jobs),
    (SELECT COUNT(*) FROM playlists),
    (SELECT COUNT(*) FROM playlist_items),
    (SELECT COUNT(*) FROM subscriptions),
    (SELECT COUNT(*) FROM playback_sessions),
    (SELECT COUNT(*) FROM watch_history);