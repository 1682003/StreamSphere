# StreamSphere Assessment 06 - Recommendation Service

## Scope
This service provides authenticated, user-specific content recommendations
using StreamSphere's existing PostgreSQL catalog and watch-history tables.

## Endpoint
`GET /v1/recommendations/me?limit=10`

Requires the StreamSphere API access token in the Authorization header:
`Authorization: Bearer <access-token>`

The service validates HS256 tokens using the same issuer, audience, and
JWT access secret as the Express API.

## Ranking
- Uses the authenticated user's watch history.
- Scores matching content categories and content types.
- Adds a bounded recency score.
- Excludes content already present in that user's watch history.
- Returns published content only.
- Uses recent published catalog content as a non-personalized fallback
  when the user has no watch history.

## Data access
Reads the existing `users`, `content`, and `watch_history` schema.
It does not create users, modify viewing history, or change subscription data.
Database access uses parameterized SQL.

## Configuration
Set `DATABASE_URL` and `JWT_ACCESS_SECRET` in the media-processing service
environment. The JWT secret must be identical to the backend access-token
secret and contain at least 32 characters.

Install dependencies:
`python -m pip install -r requirements.txt`

Run:
`python run.py`

## Tests
Run:
`python -m pytest -q`

## Limitations
This is a deterministic content-based baseline, not a trained machine-learning
model. It does not use collaborative filtering, embeddings, external user
profiles, or a popularity field because those are not present in the current
database schema. Recommendations are limited to the latest 500 published
catalog candidates and up to 100 recent watch-history rows.
