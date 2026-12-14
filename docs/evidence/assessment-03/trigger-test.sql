BEGIN;

DO $test$
DECLARE
    test_id UUID;
    actual_timestamp TIMESTAMPTZ;
BEGIN
    SELECT id
    INTO test_id
    FROM content
    ORDER BY created_at
    LIMIT 1;

    IF test_id IS NULL THEN
        RAISE EXCEPTION 'No content available.';
    END IF;

    UPDATE content
    SET updated_at = NOW() - INTERVAL '1 day'
    WHERE id = test_id;

    SELECT updated_at
    INTO actual_timestamp
    FROM content
    WHERE id = test_id;

    IF actual_timestamp <= NOW() - INTERVAL '1 minute' THEN
        RAISE EXCEPTION 'Timestamp trigger did not update timestamp.';
    END IF;
END;
$test$;

SELECT 'PASS: content updated_at trigger verified' AS result;

ROLLBACK;