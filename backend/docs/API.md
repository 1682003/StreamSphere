# StreamSphere Backend API

## Local development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env`.
3. Configure a valid PostgreSQL connection string.
4. Apply migrations using `npm run db:migrate`.
5. Start the API using `npm run dev`.

## Base URL

`http://127.0.0.1:4000/api/v1`

## Health endpoints

- `GET /api/v1/health`
- `GET /api/v1/ready`

Health confirms the application process is responding. Readiness checks
the database dependency.

## Catalog

- `GET /api/v1/catalog`
- `GET /api/v1/catalog/:id`

## Database resource collections

- `GET /api/v1/resources/media-assets`
- `GET /api/v1/resources/processing-jobs`
- `GET /api/v1/resources/subscriptions`
- `GET /api/v1/resources/playlists`
- `GET /api/v1/resources/watch-history`
- `GET /api/v1/resources/playback-sessions`
- `GET /api/v1/resources/playlist-items`

Collection endpoints support `limit` (1–100) and `offset` (0 or greater).

## Important security boundary

These resource endpoints are read-only. They do not implement user-specific
authorization or tenant isolation. Do not expose them publicly or use them
with real customer data before the security assessment implements and verifies
authentication, role checks, and record-level authorization.

Upload, payment, CDN, transcoding and playback integrations are not claimed
to be production integrations at this stage.
## Catalog write protection

`POST /api/v1/catalog` is disabled until authenticated editor/admin
authorization is implemented in Assessment 04.

Unauthenticated requests receive HTTP 403 with error code
`AUTHENTICATION_REQUIRED`.

Public catalog reads remain available through:
- `GET /api/v1/catalog`
- `GET /api/v1/catalog/:id`

Draft and non-published content is excluded from public catalog queries.
Do not treat this temporary restriction as a replacement for the
authentication, authorization, and tenant-isolation controls required
for production.