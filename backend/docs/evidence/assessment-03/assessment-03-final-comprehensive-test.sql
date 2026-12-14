BEGIN;

DO $test$

DECLARE
    v_content UUID;
    v_asset UUID;
    v_job UUID;
    v_playlist UUID;
    v_subscription UUID;
    v_session UUID;
    v_user UUID;

    v_content_title TEXT;
    v_asset_key TEXT;
    v_job_type TEXT;
    v_playlist_name TEXT;
    v_subscription_plan TEXT;
    v_session_device TEXT;
    v_watch_position INTEGER;

    v_constraint TEXT;
    v_count INTEGER;

BEGIN

    RAISE NOTICE '========== NEGATIVE CONSTRAINT TESTS ==========';

    -- --------------------------------------------------------
    -- 1. Create valid parent records for test operations
    -- --------------------------------------------------------

    INSERT INTO content (
        title,
        description,
        category,
        content_type,
        release_year,
        duration_seconds,
        status
    )
    VALUES (
        'Assessment 03 Transaction Test',
        'Temporary transactional database test record',
        'Testing',
        'movie',
        2026,
        120,
        'draft'
    )
    RETURNING id INTO v_content;

    v_user := gen_random_uuid();

    INSERT INTO media_assets (
        content_id,
        storage_key,
        asset_type,
        mime_type,
        file_size_bytes
    )
    VALUES (
        v_content,
        'assessment-03/test-source-' || gen_random_uuid()::text,
        'source',
        'video/mp4',
        1024
    )
    RETURNING id INTO v_asset;

    RAISE NOTICE 'PASS: Temporary content and media parent records created.';

    -- --------------------------------------------------------
    -- 2. content_title_nonempty_check
    -- --------------------------------------------------------

    BEGIN
        UPDATE content
        SET title = ''
        WHERE id = v_content;

        RAISE EXCEPTION 'FAIL: Empty content title was accepted.';
    EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;

        IF v_constraint <> 'content_title_nonempty_check' THEN
            RAISE EXCEPTION 'Unexpected title constraint: %', v_constraint;
        END IF;

        RAISE NOTICE 'PASS: content_title_nonempty_check';
    END;

    -- --------------------------------------------------------
    -- 3. content_category_nonempty_check
    -- --------------------------------------------------------

    BEGIN
        UPDATE content
        SET category = ''
        WHERE id = v_content;

        RAISE EXCEPTION 'FAIL: Empty category was accepted.';
    EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;

        IF v_constraint <> 'content_category_nonempty_check' THEN
            RAISE EXCEPTION 'Unexpected category constraint: %', v_constraint;
        END IF;

        RAISE NOTICE 'PASS: content_category_nonempty_check';
    END;

    -- --------------------------------------------------------
    -- 4. media_assets_storage_key_nonempty_check
    -- --------------------------------------------------------

    BEGIN
        INSERT INTO media_assets (
            content_id,
            storage_key,
            asset_type,
            mime_type
        )
        VALUES (
            v_content,
            '',
            'source',
            'video/mp4'
        );

        RAISE EXCEPTION 'FAIL: Empty media storage key was accepted.';
    EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;

        IF v_constraint <> 'media_assets_storage_key_nonempty_check' THEN
            RAISE EXCEPTION 'Unexpected storage key constraint: %', v_constraint;
        END IF;

        RAISE NOTICE 'PASS: media_assets_storage_key_nonempty_check';
    END;

    -- --------------------------------------------------------
    -- 5. media_assets_mime_type_nonempty_check
    -- --------------------------------------------------------

    BEGIN
        INSERT INTO media_assets (
            content_id,
            storage_key,
            asset_type,
            mime_type
        )
        VALUES (
            v_content,
            'assessment-03/invalid-mime-' || gen_random_uuid()::text,
            'source',
            ''
        );

        RAISE EXCEPTION 'FAIL: Empty MIME type was accepted.';
    EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;

        IF v_constraint <> 'media_assets_mime_type_nonempty_check' THEN
            RAISE EXCEPTION 'Unexpected MIME constraint: %', v_constraint;
        END IF;

        RAISE NOTICE 'PASS: media_assets_mime_type_nonempty_check';
    END;

    -- --------------------------------------------------------
    -- 6. processing_jobs_job_type_nonempty_check
    -- --------------------------------------------------------

    BEGIN
        INSERT INTO processing_jobs (
            asset_id,
            job_type,
            idempotency_key
        )
        VALUES (
            v_asset,
            '',
            'assessment-03-invalid-job-type-' || gen_random_uuid()::text
        );

        RAISE EXCEPTION 'FAIL: Empty processing job type was accepted.';
    EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;

        IF v_constraint <> 'processing_jobs_job_type_nonempty_check' THEN
            RAISE EXCEPTION 'Unexpected job type constraint: %', v_constraint;
        END IF;

        RAISE NOTICE 'PASS: processing_jobs_job_type_nonempty_check';
    END;

    -- --------------------------------------------------------
    -- 7. processing_jobs_idempotency_key_nonempty_check
    -- --------------------------------------------------------

    BEGIN
        INSERT INTO processing_jobs (
            asset_id,
            job_type,
            idempotency_key
        )
        VALUES (
            v_asset,
            'transcode',
            ''
        );

        RAISE EXCEPTION 'FAIL: Empty idempotency key was accepted.';
    EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;

        IF v_constraint <> 'processing_jobs_idempotency_key_nonempty_check' THEN
            RAISE EXCEPTION 'Unexpected idempotency constraint: %', v_constraint;
        END IF;

        RAISE NOTICE 'PASS: processing_jobs_idempotency_key_nonempty_check';
    END;

    -- --------------------------------------------------------
    -- 8. playlists_name_nonempty_check
    -- --------------------------------------------------------

    BEGIN
        INSERT INTO playlists (
            user_id,
            name
        )
        VALUES (
            v_user,
            ''
        );

        RAISE EXCEPTION 'FAIL: Empty playlist name was accepted.';
    EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;

        IF v_constraint <> 'playlists_name_nonempty_check' THEN
            RAISE EXCEPTION 'Unexpected playlist constraint: %', v_constraint;
        END IF;

        RAISE NOTICE 'PASS: playlists_name_nonempty_check';
    END;

    -- --------------------------------------------------------
    -- 9. subscriptions_plan_code_nonempty_check
    -- --------------------------------------------------------

    BEGIN
        INSERT INTO subscriptions (
            user_id,
            plan_code,
            status,
            starts_at,
            ends_at
        )
        VALUES (
            v_user,
            '',
            'active',
            NOW(),
            NOW() + INTERVAL '30 days'
        );

        RAISE EXCEPTION 'FAIL: Empty subscription plan was accepted.';
    EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;

        IF v_constraint <> 'subscriptions_plan_code_nonempty_check' THEN
            RAISE EXCEPTION 'Unexpected subscription constraint: %', v_constraint;
        END IF;

        RAISE NOTICE 'PASS: subscriptions_plan_code_nonempty_check';
    END;

    -- --------------------------------------------------------
    -- 10. playback_sessions_expiry_after_start_check
    -- --------------------------------------------------------

    BEGIN
        INSERT INTO playback_sessions (
            user_id,
            content_id,
            device_id,
            status,
            started_at,
            expires_at
        )
        VALUES (
            v_user,
            v_content,
            'assessment-03-invalid-device',
            'active',
            NOW(),
            NOW() - INTERVAL '1 minute'
        );

        RAISE EXCEPTION 'FAIL: Invalid playback expiry was accepted.';
    EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;

        IF v_constraint <> 'playback_sessions_expiry_after_start_check' THEN
            RAISE EXCEPTION 'Unexpected playback constraint: %', v_constraint;
        END IF;

        RAISE NOTICE 'PASS: playback_sessions_expiry_after_start_check';
    END;

    RAISE NOTICE 'PASS: All nine hardening constraints rejected invalid values.';

    -- ========================================================
    -- FULL CRUD TESTS
    -- ========================================================

    RAISE NOTICE '========== FULL CRUD TESTS ==========';

    -- --------------------------------------------------------
    -- 11. CONTENT INSERT / SELECT / UPDATE / DELETE
    -- --------------------------------------------------------

    SELECT title
    INTO v_content_title
    FROM content
    WHERE id = v_content;

    IF v_content_title <> 'Assessment 03 Transaction Test' THEN
        RAISE EXCEPTION 'Content SELECT failed.';
    END IF;

    UPDATE content
    SET title = 'Assessment 03 Updated Content'
    WHERE id = v_content;

    SELECT title
    INTO v_content_title
    FROM content
    WHERE id = v_content;

    IF v_content_title <> 'Assessment 03 Updated Content' THEN
        RAISE EXCEPTION 'Content UPDATE verification failed.';
    END IF;

    RAISE NOTICE 'PASS: Content INSERT / SELECT / UPDATE';

    -- --------------------------------------------------------
    -- 12. MEDIA ASSET INSERT / SELECT / UPDATE
    -- --------------------------------------------------------

    SELECT storage_key
    INTO v_asset_key
    FROM media_assets
    WHERE id = v_asset;

    IF v_asset_key IS NULL THEN
        RAISE EXCEPTION 'Media asset SELECT failed.';
    END IF;

    UPDATE media_assets
    SET storage_key = 'assessment-03/updated-' || gen_random_uuid()::text
    WHERE id = v_asset;

    SELECT storage_key
    INTO v_asset_key
    FROM media_assets
    WHERE id = v_asset;

    IF v_asset_key NOT LIKE 'assessment-03/updated-%' THEN
        RAISE EXCEPTION 'Media asset UPDATE failed.';
    END IF;

    RAISE NOTICE 'PASS: Media asset INSERT / SELECT / UPDATE';

    -- --------------------------------------------------------
    -- 13. PROCESSING JOB INSERT / SELECT / UPDATE
    -- --------------------------------------------------------

    INSERT INTO processing_jobs (
        asset_id,
        job_type,
        status,
        idempotency_key
    )
    VALUES (
        v_asset,
        'transcode',
        'queued',
        'assessment-03-crud-' || gen_random_uuid()::text
    )
    RETURNING id INTO v_job;

    SELECT job_type
    INTO v_job_type
    FROM processing_jobs
    WHERE id = v_job;

    IF v_job_type <> 'transcode' THEN
        RAISE EXCEPTION 'Processing job SELECT failed.';
    END IF;

    UPDATE processing_jobs
    SET status = 'running'
    WHERE id = v_job;

    SELECT status
    INTO v_job_type
    FROM processing_jobs
    WHERE id = v_job;

    IF v_job_type <> 'running' THEN
        RAISE EXCEPTION 'Processing job UPDATE failed.';
    END IF;

    RAISE NOTICE 'PASS: Processing job INSERT / SELECT / UPDATE';

    -- --------------------------------------------------------
    -- 14. PLAYLIST INSERT / SELECT / UPDATE
    -- --------------------------------------------------------

    INSERT INTO playlists (
        user_id,
        name
    )
    VALUES (
        v_user,
        'Assessment 03 CRUD Playlist'
    )
    RETURNING id INTO v_playlist;

    SELECT name
    INTO v_playlist_name
    FROM playlists
    WHERE id = v_playlist;

    IF v_playlist_name <> 'Assessment 03 CRUD Playlist' THEN
        RAISE EXCEPTION 'Playlist SELECT failed.';
    END IF;

    UPDATE playlists
    SET name = 'Assessment 03 Updated Playlist'
    WHERE id = v_playlist;

    SELECT name
    INTO v_playlist_name
    FROM playlists
    WHERE id = v_playlist;

    IF v_playlist_name <> 'Assessment 03 Updated Playlist' THEN
        RAISE EXCEPTION 'Playlist UPDATE failed.';
    END IF;

    RAISE NOTICE 'PASS: Playlist INSERT / SELECT / UPDATE';

    -- --------------------------------------------------------
    -- 15. PLAYLIST ITEM INSERT / SELECT / UPDATE
    -- --------------------------------------------------------

    INSERT INTO playlist_items (
        playlist_id,
        content_id
    )
    VALUES (
        v_playlist,
        v_content
    );

    SELECT COUNT(*)
    INTO v_count
    FROM playlist_items
    WHERE playlist_id = v_playlist
      AND content_id = v_content;

    IF v_count <> 1 THEN
        RAISE EXCEPTION 'Playlist item INSERT/SELECT failed.';
    END IF;

    UPDATE playlist_items
    SET added_at = NOW() - INTERVAL '1 minute'
    WHERE playlist_id = v_playlist
      AND content_id = v_content;

    IF NOT EXISTS (
        SELECT 1
        FROM playlist_items
        WHERE playlist_id = v_playlist
          AND content_id = v_content
          AND added_at < NOW()
    ) THEN
        RAISE EXCEPTION 'Playlist item UPDATE failed.';
    END IF;

    RAISE NOTICE 'PASS: Playlist item INSERT / SELECT / UPDATE';

    -- --------------------------------------------------------
    -- 16. SUBSCRIPTION INSERT / SELECT / UPDATE
    -- --------------------------------------------------------

    INSERT INTO subscriptions (
        user_id,
        plan_code,
        status,
        starts_at,
        ends_at
    )
    VALUES (
        v_user,
        'assessment-test',
        'active',
        NOW(),
        NOW() + INTERVAL '30 days'
    )
    RETURNING id INTO v_subscription;

    SELECT plan_code
    INTO v_subscription_plan
    FROM subscriptions
    WHERE id = v_subscription;

    IF v_subscription_plan <> 'assessment-test' THEN
        RAISE EXCEPTION 'Subscription SELECT failed.';
    END IF;

    UPDATE subscriptions
    SET status = 'cancelled'
    WHERE id = v_subscription;

    IF NOT EXISTS (
        SELECT 1
        FROM subscriptions
        WHERE id = v_subscription
          AND status = 'cancelled'
    ) THEN
        RAISE EXCEPTION 'Subscription UPDATE failed.';
    END IF;

    RAISE NOTICE 'PASS: Subscription INSERT / SELECT / UPDATE';

    -- --------------------------------------------------------
    -- 17. PLAYBACK SESSION INSERT / SELECT / UPDATE
    -- --------------------------------------------------------

    INSERT INTO playback_sessions (
        user_id,
        content_id,
        device_id,
        status,
        started_at,
        expires_at
    )
    VALUES (
        v_user,
        v_content,
        'assessment-03-device',
        'active',
        NOW(),
        NOW() + INTERVAL '1 hour'
    )
    RETURNING id INTO v_session;

    SELECT device_id
    INTO v_session_device
    FROM playback_sessions
    WHERE id = v_session;

    IF v_session_device <> 'assessment-03-device' THEN
        RAISE EXCEPTION 'Playback session SELECT failed.';
    END IF;

    UPDATE playback_sessions
    SET status = 'revoked'
    WHERE id = v_session;

    IF NOT EXISTS (
        SELECT 1
        FROM playback_sessions
        WHERE id = v_session
          AND status = 'revoked'
    ) THEN
        RAISE EXCEPTION 'Playback session UPDATE failed.';
    END IF;

    RAISE NOTICE 'PASS: Playback session INSERT / SELECT / UPDATE';

    -- --------------------------------------------------------
    -- 18. WATCH HISTORY INSERT / SELECT / UPDATE
    -- --------------------------------------------------------

    INSERT INTO watch_history (
        user_id,
        content_id,
        position_seconds,
        completed
    )
    VALUES (
        v_user,
        v_content,
        15,
        FALSE
    );

    SELECT position_seconds
    INTO v_watch_position
    FROM watch_history
    WHERE user_id = v_user
      AND content_id = v_content;

    IF v_watch_position <> 15 THEN
        RAISE EXCEPTION 'Watch history SELECT failed.';
    END IF;

    UPDATE watch_history
    SET position_seconds = 45
    WHERE user_id = v_user
      AND content_id = v_content;

    SELECT position_seconds
    INTO v_watch_position
    FROM watch_history
    WHERE user_id = v_user
      AND content_id = v_content;

    IF v_watch_position <> 45 THEN
        RAISE EXCEPTION 'Watch history UPDATE failed.';
    END IF;

    RAISE NOTICE 'PASS: Watch history INSERT / SELECT / UPDATE';

    -- ========================================================
    -- DELETE AND CASCADE VERIFICATION
    -- ========================================================

    RAISE NOTICE '========== DELETE AND CASCADE TESTS ==========';

    -- Delete content. Dependent media, processing jobs,
    -- playlist items, watch history and playback sessions
    -- must be removed through configured FK cascades.

    DELETE FROM content
    WHERE id = v_content;

    IF EXISTS (
        SELECT 1 FROM content WHERE id = v_content
    ) THEN
        RAISE EXCEPTION 'Content DELETE failed.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM media_assets WHERE id = v_asset
    ) THEN
        RAISE EXCEPTION 'Media asset cascade DELETE failed.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM processing_jobs WHERE id = v_job
    ) THEN
        RAISE EXCEPTION 'Processing job cascade DELETE failed.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM playlist_items
        WHERE playlist_id = v_playlist
    ) THEN
        RAISE EXCEPTION 'Playlist item cascade DELETE failed.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM watch_history
        WHERE user_id = v_user
    ) THEN
        RAISE EXCEPTION 'Watch history cascade DELETE failed.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM playback_sessions
        WHERE id = v_session
    ) THEN
        RAISE EXCEPTION 'Playback session cascade DELETE failed.';
    END IF;

    RAISE NOTICE 'PASS: Content DELETE and dependent FK cascades';

    -- Playlist is independent of content deletion.
    DELETE FROM playlists
    WHERE id = v_playlist;

    IF EXISTS (
        SELECT 1 FROM playlists WHERE id = v_playlist
    ) THEN
        RAISE EXCEPTION 'Playlist DELETE failed.';
    END IF;

    RAISE NOTICE 'PASS: Playlist DELETE';

    -- Subscription is independently deleted.
    DELETE FROM subscriptions
    WHERE id = v_subscription;

    IF EXISTS (
        SELECT 1 FROM subscriptions WHERE id = v_subscription
    ) THEN
        RAISE EXCEPTION 'Subscription DELETE failed.';
    END IF;

    RAISE NOTICE 'PASS: Subscription DELETE';

    RAISE NOTICE '========== ALL TRANSACTIONAL ASSERTIONS PASSED ==========';

END;
$test$;

ROLLBACK;

SELECT 'PASS: All test changes rolled back.' AS final_result;