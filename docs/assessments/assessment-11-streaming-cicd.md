# Assessment 11 — Streaming CI/CD Pipeline

## Objective

Automate StreamSphere quality checks and production container builds through GitHub Actions.

## Workflow

File: `.github/workflows/ci.yml`

Triggers:
- Push to main.
- Push to assessment branches.
- Pull requests targeting main.
- Manual workflow dispatch.

## Automated jobs

### 1. Backend API and database tests
- Node.js 22.
- PostgreSQL 16 service container.
- Install dependencies with npm ci.
- Apply database migrations.
- Run Vitest backend suite.

### 2. Frontend validation
- Node.js 22.
- Install dependencies with npm ci.
- Run Vitest unit tests.
- Run ESLint.
- Build the production Next.js application.

### 3. Python media processing
- Python 3.12.
- Install requirements.
- Run the complete pytest suite.

### 4. Dependency security
- npm audit for backend dependencies.
- npm audit for frontend dependencies.
- pip-audit for Python dependencies.
- High-severity npm findings and pip-audit findings fail the job.

### 5. Docker builds
- Build backend image.
- Build frontend image.
- Build media-processing image.
- Use GitHub Actions build cache.
- Do not push images from this assessment workflow.

### 6. Final CI result
The final job fails unless all required test, security and Docker jobs succeed.

## Security and reliability notes

- CI uses isolated, disposable PostgreSQL service containers.
- CI credentials are synthetic test-only values.
- Production `.env` files and secrets are not uploaded.
- No production deployment is claimed.
- Docker images are built but not published.
- Redis is not represented as an application queue integration.
- Provider integrations remain mock/sandbox implementations.

## Deployment limitation

Automated staging deployment remains pending until a real staging target, deployment procedure and protected deployment credentials are configured.

## Evidence

Successful GitHub Actions run URLs and job results must be added after the workflow executes.