# Express API Route Inventory

Generated: 2026-12-14T18:08:31.591Z

Total discovered route declarations: **23**

| Method | Path | Source |
|---|---|---|
| GET | `/` | `backend/src/routes/catalog.js` |
| GET | `/` | `backend/src/routes/recommendations.js` |
| POST | `/` | `backend/src/routes/catalog.js` |
| GET | `/:id` | `backend/src/routes/catalog.js` |
| GET | `/:resource` | `backend/src/routes/resources.js` |
| GET | `/:resource/:id` | `backend/src/routes/resources.js` |
| POST | `/cdn/signed-url` | `backend/src/routes/integrations.js` |
| GET | `/history` | `backend/src/routes/playback.js` |
| POST | `/login` | `backend/src/routes/auth.js` |
| POST | `/logout` | `backend/src/routes/auth.js` |
| GET | `/me` | `backend/src/routes/auth.js` |
| POST | `/notifications/email` | `backend/src/routes/integrations.js` |
| POST | `/payments/checkout` | `backend/src/routes/integrations.js` |
| GET | `/playlist-items/:playlistId/:contentId` | `backend/src/routes/resources.js` |
| POST | `/refresh` | `backend/src/routes/auth.js` |
| POST | `/register` | `backend/src/routes/auth.js` |
| GET | `/sessions` | `backend/src/routes/playback.js` |
| POST | `/sessions` | `backend/src/routes/playback.js` |
| DELETE | `/sessions/:id` | `backend/src/routes/playback.js` |
| PUT | `/sessions/:id/progress` | `backend/src/routes/playback.js` |
| POST | `/storage/upload-url` | `backend/src/routes/integrations.js` |
| POST | `/transcoding/jobs` | `backend/src/routes/integrations.js` |
| POST | `/webhooks/payment` | `backend/src/routes/integrations.js` |

## Contract accuracy

This inventory is generated from Express router declarations and application mounts.
The OpenAPI file provides route-level documentation scaffolding. Its generic response descriptions are not a substitute for verified request/response schemas.
Authentication and authorization must be checked against route middleware and implementation.
