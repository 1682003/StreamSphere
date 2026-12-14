BEGIN;

ALTER TABLE subscriptions
    ADD CONSTRAINT subscriptions_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    NOT VALID;

ALTER TABLE playlists
    ADD CONSTRAINT playlists_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    NOT VALID;

ALTER TABLE watch_history
    ADD CONSTRAINT watch_history_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    NOT VALID;

ALTER TABLE playback_sessions
    ADD CONSTRAINT playback_sessions_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    NOT VALID;

ALTER TABLE subscriptions
    VALIDATE CONSTRAINT subscriptions_user_id_fkey;

ALTER TABLE playlists
    VALIDATE CONSTRAINT playlists_user_id_fkey;

ALTER TABLE watch_history
    VALIDATE CONSTRAINT watch_history_user_id_fkey;

ALTER TABLE playback_sessions
    VALIDATE CONSTRAINT playback_sessions_user_id_fkey;

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id
    ON subscriptions(user_id);

CREATE INDEX IF NOT EXISTS idx_playlists_user_id
    ON playlists(user_id);

CREATE INDEX IF NOT EXISTS idx_watch_history_user_id
    ON watch_history(user_id);

CREATE INDEX IF NOT EXISTS idx_playback_sessions_user_id
    ON playback_sessions(user_id);

COMMIT;