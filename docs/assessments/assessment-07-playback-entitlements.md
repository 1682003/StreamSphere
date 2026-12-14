# Assessment 07 — Playback and Entitlements

## Implemented API

Base path: `/api/v1/playback`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/sessions` | Validate subscription and published media, then create a playback session |
| GET | `/sessions` | List the authenticated user's sessions |
| DELETE | `/sessions/:id` | Revoke an active session owned by the user |
| PUT | `/sessions/:id/progress` | Record playback progress and completion |
| GET | `/history` | List the authenticated user's watch history |

## Entitlement rules

- Playback requires an authenticated customer or administrator.
- An active or trialing subscription must have started and must not have expired.
- Content must have `published` status.
- At least one source or rendition media asset must exist.
- Playback sessions expire after four hours.
- Playback tokens are signed JWTs with a five-minute lifetime and a playback-specific audience.
- Storage keys are not returned to clients.
- Session listing, revocation, progress updates, and history are restricted to the authenticated user.
- Expired active sessions are marked expired when a new session is created.

## Watch history

Progress is stored using the existing unique `(user_id, content_id)` key. Repeated updates upsert the same history record. Completion is sticky: a completed record is not changed back to incomplete by a later progress update.

## Limitations

This assessment creates an authorization/session layer and a short-lived playback grant. It does not implement a media CDN, HLS/DASH manifest server, signed object-storage URL, DRM, or a production streaming data plane. A playback token alone does not stream media.