SELECT
    conrelid::regclass AS table_name,
    conname AS constraint_name,
    contype AS constraint_type,
    pg_get_constraintdef(oid) AS definition,
    convalidated AS validated
FROM pg_constraint
WHERE connamespace = 'public'::regnamespace
  AND contype IN ('f', 'p', 'u')
ORDER BY conrelid::regclass::text, conname;