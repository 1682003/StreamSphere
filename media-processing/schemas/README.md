# Media Metadata Schema Versioning

## Current version: 1.0.0

The canonical versioned JSON Schema is:
`media-processing/schemas/media-metadata.v1.schema.json`

### Compatibility rules

- Patch: clarify documentation without changing validation behavior.
- Minor: add optional fields while preserving existing consumers.
- Major: remove/rename fields or change required-field semantics.
- Never silently overwrite a released schema version.
- Add a new versioned schema file for breaking changes.
- Record migration and compatibility notes before changing consumers.
- Keep PostgreSQL as the authoritative system of record.

### Processing contract

Processing services must validate incoming metadata, reject unsupported schema versions,
and avoid silently dropping unknown fields. Jobs must remain retry-safe and idempotent.
This schema is a versioned contract artifact; existing application models and database
migrations must be updated deliberately before claiming runtime enforcement.