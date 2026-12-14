# StreamSphere
## Video Content, Playback Entitlements & Subscription Platform

StreamSphere is an educational OTT-style platform implementing content discovery, subscription-aware playback authorization, media processing, recommendations, integrations, automated testing and local containerized deployment.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Backend | Node.js, Express 5 |
| Media service | Python, FastAPI, Pydantic |
| Database | PostgreSQL 16 |
| Cache infrastructure | Redis 7 |
| Reverse proxy | Nginx |
| Testing | Vitest, Supertest, pytest, HTTPX, Playwright |
| Infrastructure | Docker Compose |
| CI/CD | GitHub Actions |

## Repository Structure

- `frontend/` - Next.js application.
- `backend/` - Express REST API.
- `media-processing/` - Python media-processing service.
- `compose.yaml` - Local container deployment.
- `nginx/` - Reverse proxy configuration.
- `deploy/` - Operational scripts.
- `docs/assessments/` - Assessment documentation.
- `docs/api/` - API documentation artifacts.
- `docs/evidence/` - Assessment execution evidence.
- `scripts/incidents/` - Incident simulation scripts.

## Local Services

| Service | Address |
|---|---|
| Frontend | http://localhost:3001 |
| Backend health | http://localhost:4001/api/v1/health |
| Backend readiness | http://localhost:4001/api/v1/ready |
| Media processing | http://localhost:18021/health |
| Nginx reverse proxy | http://localhost:8080 |
| Proxy backend health | http://localhost:8080/api/v1/health |

## Docker

The local deployment uses `.env.docker`. Keep this file private and never commit its secrets.

Validate configuration:

`docker compose --env-file .env.docker config --quiet`

Start services:

`docker compose --env-file .env.docker up -d`

Inspect services:

`docker compose --env-file .env.docker ps`

Do not delete named volumes during routine maintenance.

## Development and Testing

Backend:

`cd backend`
`npm install`
`npm test`

Frontend:

`cd frontend`
`npm install`
`npm test`
`npm run lint`
`npm run build`

Python:

`cd media-processing`
`python -m venv .venv`
`.venv\Scripts\Activate.ps1`
`pip install -r requirements.txt`
`python -m pytest -q`

Database migrations:

`cd backend`
`npm run db:migrate`

## API Documentation

See `docs/api/README.md`.

Available artifacts include the Express API inventory, Express OpenAPI specification, FastAPI OpenAPI capture and Postman starter collection. These artifacts do not imply that every endpoint contract has been exhaustively verified.

## Security

- Backend authentication and authorization protect applicable routes.
- Playback session creation checks subscription status and published media.
- Playback tokens have short lifetimes.
- Playback sessions and history are user-scoped.
- Secrets are supplied through environment configuration.
- Use synthetic data for demonstrations.

## Integration Limitations

- Storage upload and CDN integrations use mock/signed URL boundaries.
- Payment checkout is sandbox/mock functionality.
- Email notification delivery is not connected to a real provider.
- Transcoding jobs do not use a durable distributed worker.
- Redis is provisioned but is not integrated as a durable job queue.
- The media JobManager is in-memory and synchronous.
- Nginx deployment is local HTTP, not production HTTPS.
- PostgreSQL backup tooling does not establish off-site backup or successful restore testing.
- Production DRM, HLS/DASH delivery infrastructure and managed CDN are not claimed.

## Fifteen Assessments

1. Streaming frontend
2. Streaming backend APIs
3. Media database
4. Streaming security
5. Python media processing
6. FastAPI recommendations
7. Playback entitlements
8. Media integrations
9. Docker containerization
10. Git media workflow
11. Streaming CI/CD
12. Streaming testing
13. Streaming API documentation
14. Streaming deployment
15. Streaming incident simulation

See `docs/assessments/` and `docs/evidence/`.

## CI/CD

GitHub Actions workflows are located in `.github/workflows/`. The CI pipeline validates backend tests, frontend tests/lint/build, Python tests, dependency security and Docker image builds.

## Project Status

All 15 assessment pull requests have been merged into `main`. This represents completion of the educational assessment workflow, not certification of production readiness.

Production work would still require durable job processing, real provider integrations, HTTPS, operational monitoring, backup/restore drills and a production security review.