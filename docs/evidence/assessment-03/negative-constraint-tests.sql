DO $test$
DECLARE
    test_id UUID;
    actual_constraint TEXT;
BEGIN
    SELECT id INTO test_id
    FROM content
    ORDER BY created_at
    LIMIT 1;

    IF test_id IS NULL THEN
        RAISE EXCEPTION 'No content record available for negative tests.';
    END IF;

    -- Empty title must be rejected.
    BEGIN
        UPDATE content
        SET title = ''
        WHERE id = test_id;

        RAISE EXCEPTION 'FAIL: Empty title was accepted.';
    EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS actual_constraint = CONSTRAINT_NAME;

        IF actual_constraint <> 'content_title_nonempty_check' THEN
            RAISE EXCEPTION 'Unexpected title constraint: %', actual_constraint;
        END IF;

        RAISE NOTICE 'PASS: Empty title rejected by expected constraint.';
    END;

    -- Empty category must be rejected.
    BEGIN
        UPDATE content
        SET category = ''
        WHERE id = test_id;

        RAISE EXCEPTION 'FAIL: Empty category was accepted.';
    EXCEPTION WHEN check_violation THEN
        GET STACKED DIAGNOSTICS actual_constraint = CONSTRAINT_NAME;

        IF actual_constraint <> 'content_category_nonempty_check' THEN
            RAISE EXCEPTION 'Unexpected category constraint: %', actual_constraint;
        END IF;

        RAISE NOTICE 'PASS: Empty category rejected by expected constraint.';
    END;
END;
$test$;

SELECT 'PASS: Negative constraint tests completed.' AS result;