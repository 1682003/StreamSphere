BEGIN;

CREATE INDEX IF NOT EXISTS idx_processing_jobs_asset_id
    ON processing_jobs(asset_id);

CREATE INDEX IF NOT EXISTS idx_playback_sessions_content
    ON playback_sessions(content_id);

CREATE INDEX IF NOT EXISTS idx_playlist_items_content
    ON playlist_items(content_id);

CREATE INDEX IF NOT EXISTS idx_watch_history_content
    ON watch_history(content_id);

ALTER TABLE content
    ADD CONSTRAINT content_title_nonempty_check
    CHECK (length(btrim(title)) > 0);

ALTER TABLE content
    ADD CONSTRAINT content_category_nonempty_check
    CHECK (length(btrim(category)) > 0);

ALTER TABLE media_assets
    ADD CONSTRAINT media_assets_storage_key_nonempty_check
    CHECK (length(btrim(storage_key)) > 0);

ALTER TABLE media_assets
    ADD CONSTRAINT media_assets_mime_type_nonempty_check
    CHECK (length(btrim(mime_type)) > 0);

ALTER TABLE processing_jobs
    ADD CONSTRAINT processing_jobs_job_type_nonempty_check
    CHECK (length(btrim(job_type)) > 0);

ALTER TABLE processing_jobs
    ADD CONSTRAINT processing_jobs_idempotency_key_nonempty_check
    CHECK (length(btrim(idempotency_key)) > 0);

ALTER TABLE playlists
    ADD CONSTRAINT playlists_name_nonempty_check
    CHECK (length(btrim(name)) > 0);

ALTER TABLE subscriptions
    ADD CONSTRAINT subscriptions_plan_code_nonempty_check
    CHECK (length(btrim(plan_code)) > 0);

ALTER TABLE playback_sessions
    ADD CONSTRAINT playback_sessions_expiry_after_start_check
    CHECK (expires_at > started_at);

CREATE OR REPLACE FUNCTION public.streamsphere_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_content_updated_at ON content;

CREATE TRIGGER trg_content_updated_at
BEFORE UPDATE ON content
FOR EACH ROW
EXECUTE FUNCTION public.streamsphere_set_updated_at();

DROP TRIGGER IF EXISTS trg_processing_jobs_updated_at ON processing_jobs;

CREATE TRIGGER trg_processing_jobs_updated_at
BEFORE UPDATE ON processing_jobs
FOR EACH ROW
EXECUTE FUNCTION public.streamsphere_set_updated_at();

DROP TRIGGER IF EXISTS trg_watch_history_updated_at ON watch_history;

CREATE TRIGGER trg_watch_history_updated_at
BEFORE UPDATE ON watch_history
FOR EACH ROW
EXECUTE FUNCTION public.streamsphere_set_updated_at();

COMMIT;