# Assessment 06 - Express Integration

## Public application endpoint
GET /api/v1/recommendations?limit=10

The Express API authenticates the caller using the existing requireAuth
middleware. This middleware verifies the access token and checks that the
account exists and is active before forwarding the request.

## Internal service
The Express API forwards the original bearer token to:

GET http://127.0.0.1:18020/v1/recommendations/me

The internal FastAPI service independently verifies the JWT signature,
issuer, audience, and expiration.

## Configuration
Backend:
RECOMMENDATION_SERVICE_URL=http://127.0.0.1:18020

Recommendation service:
DATABASE_URL=<same PostgreSQL database connection>
JWT_ACCESS_SECRET=<same backend JWT access secret>

Do not expose the JWT secret in frontend configuration.

## Failure behavior
- Invalid limit: HTTP 400.
- Missing or invalid user token: HTTP 401.
- Recommendation service timeout or outage: HTTP 503.
- Successful response: recommendation data and metadata.

## Important limitations
The current database has no published content and no watch-history rows.
Consequently, an empty recommendation list is an expected result until
published catalog entries and viewing history exist.

The ranking is a deterministic category/content-type/recency heuristic.
It is not a trained machine-learning model.
