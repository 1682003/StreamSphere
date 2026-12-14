# Assessment 05 - Python Media Processing

## Objective

Provide a Python service for media-related processing operations.

## Implementation

The Python service is located in `media-processing/`.

The project uses Python, FastAPI, Pydantic, Pillow and pytest. Its responsibilities include media input validation and image-related processing such as thumbnail generation.

## Processing responsibilities

- Validate media-related input.
- Validate filenames and permitted paths.
- Process supported image inputs.
- Generate thumbnail outputs.
- Reject invalid inputs.
- Protect against path traversal.
- Track processing jobs and idempotency behavior.

## Runtime

The Docker deployment exposes the media-processing service on host port `18021`, mapped to container port `18020`.

Health endpoint:

`http://localhost:18021/health`

## Testing

Run from `media-processing/`:

`python -m pytest -q`

The assessment evidence includes Python environment, dependency, compilation, benchmark and test records.

See `docs/evidence/assessment-05/`.

## Job-processing limitations

The current JobManager is in-memory and synchronous. It is not a durable distributed queue. Redis is deployed separately but is not integrated as a durable processing queue.

Automatic recovery of queued work after a process restart is not established.