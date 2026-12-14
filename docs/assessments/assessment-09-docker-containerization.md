# Assessment 09 - Docker & Containerization

## Objective
Containerize the StreamSphere frontend, backend and media-processing service, and provide a reproducible local multi-service deployment.

## Docker artifacts
- `frontend/Dockerfile`: multi-stage Next.js standalone production image.
- `backend/Dockerfile`: production Node.js image using locked dependencies.
- `media-processing/Dockerfile`: Python 3.12 image with FFmpeg.
- `compose.yaml`: frontend, backend, migration, media-processing, PostgreSQL and Redis services.
- `.dockerignore` files: exclude local dependencies, environment files and generated artifacts.

## Deployment architecture
- Frontend: host port 3001 -> container port 3000.
- Backend: host port 4001 -> container port 4000.
- Media processing: host port 18021 -> container port 18020.
- PostgreSQL: host port 55433 -> container port 5432.
- Redis: host port 56379 -> container port 6379.
- PostgreSQL and Redis use separate named persistent volumes.
- Application and data services use separate Docker networks.
- Backend starts after migrations complete and dependencies become healthy.
- Database migration execution is performed by a dedicated one-shot service.

## Security and reliability
- Frontend, backend and media-processing runtime containers use non-root users.
- Health checks are configured for the application and infrastructure services.
- Docker environment values are supplied through an ignored local `.env.docker` file.
- No environment secrets are copied into application images.
- Existing local PostgreSQL port 55432 and its data directory are kept separate from the Docker database.

## Verification
The Docker Compose configuration was validated, all four application/migration images built, and the stack started successfully. HTTP health/readiness checks for the frontend, backend, backend readiness, media health and media readiness returned HTTP 200. All five SQL migrations reported successful execution.

The unauthenticated recommendation route returned HTTP 401, confirming its authentication boundary. The backend recommendation URL is configured with `RECOMMENDATION_SERVICE_URL` and the internal Compose hostname.

## Explicit limitations
Redis is deployed as infrastructure but is not yet integrated into application job processing. Media-processing jobs remain synchronous, in-memory and non-durable. No distributed worker or durable Redis queue is claimed. Successful authenticated recommendation delivery was not established by this assessment.

## Evidence
See `docs/evidence/assessment-09/`.
