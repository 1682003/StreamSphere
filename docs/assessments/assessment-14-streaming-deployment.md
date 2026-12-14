# Assessment 14 — Streaming Deployment

## Implemented
- Docker Compose deployment topology.
- Nginx reverse proxy on localhost port 8080.
- `/api/` routed to Express and `/` routed to Next.js.
- Container health checks.
- PostgreSQL backup script using raw SQL output.

## Security and operations
- `.env.docker` remains excluded from Git.
- PostgreSQL and Redis remain on the internal data network.
- Direct application ports remain loopback-bound.
- Backups must be encrypted and copied off-host.
- Restore drills, retention and monitoring alerts remain operational requirements.

## Limitations
- This is a local Docker deployment, not public production hosting.
- Nginx currently uses HTTP, not trusted production HTTPS.
- No managed object storage or real CDN is configured.
- Provider integrations remain sandbox/mock implementations.
- Backup script covers PostgreSQL only; media and Redis need separate backup policies.
- Redis is provisioned but media jobs are not a durable distributed queue.

## Verification
Nginx configuration, Compose configuration, container health and HTTP proxy
responses are verified by the Assessment 14 execution evidence.