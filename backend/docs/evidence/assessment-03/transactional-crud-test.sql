BEGIN;

DO $test$
DECLARE
    test_id UUID;
    original_title TEXT;
    changed_title TEXT;
    actual_title TEXT;
BEGIN
    SELECT id, title
    INTO test_id, original_title
    FROM content
    ORDER BY created_at
    LIMIT 1;

    IF test_id IS NULL THEN
        RAISE EXCEPTION 'No content record available.';
    END IF;

    -- UPDATE
    changed_title := LEFT(original_title, 170) || '__DB_TEST__';

    UPDATE content
    SET title = changed_title
    WHERE id = test_id;

    -- READ after update
    SELECT title INTO actual_title
    FROM content
    WHERE id = test_id;

    IF actual_title <> changed_title THEN
        RAISE EXCEPTION 'Transactional UPDATE/READ verification failed.';
    END IF;

    RAISE NOTICE 'PASS: Transactional UPDATE and READ verified.';

    -- Verify primary key uniqueness metadata.
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'content'::regclass
          AND contype = 'p'
    ) THEN
        RAISE EXCEPTION 'Content primary key missing.';
    END IF;

    RAISE NOTICE 'PASS: Content primary key exists.';
END;
$test$;

ROLLBACK;

SELECT 'PASS: CRUD transaction rolled back.' AS result;