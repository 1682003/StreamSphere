# Assessment 13 — Streaming API Documentation

## Deliverables

- `docs/api/express-api-inventory.md` — generated Express route inventory.
- `docs/api/express-api-inventory.json` — machine-readable route inventory.
- `docs/api/express-openapi.yaml` — OpenAPI 3.1 route-level specification.
- `docs/api/media-processing-openapi.json` — FastAPI OpenAPI capture, when the service is reachable.
- `docs/api/streamsphere.postman_collection.json` — starter Postman collection.

## API areas

The Express inventory is generated from the actual route declarations and mount prefixes in the repository. It covers authentication, catalog, resources, playback, recommendations and integrations where those routes are mounted.

The FastAPI specification is captured from the running service's `/openapi.json` endpoint when available.

## Authentication

Protected API requests use bearer JWT authentication. The Postman collection includes a configurable `accessToken` variable. Register or log in through the authentication API and provide the returned access token before calling protected endpoints.

## Contract accuracy and limitations

The generated Express OpenAPI file documents discovered paths, methods, path parameters and common HTTP response categories. It intentionally does not invent exact request or response schemas. Those must be verified against the corresponding route implementation before treating this file as a complete consumer contract.

The Postman collection is a starter collection, not a claim that every endpoint has been manually exercised. Provider integrations remain mock/sandbox implementations as documented in their assessment.