# StreamSphere Media Processing

## Capabilities
- Image metadata extraction and SHA-256 integrity hashing.
- Image thumbnail generation.
- Optional FFprobe audio/video metadata extraction.
- Optional FFmpeg video thumbnail generation.
- File extension, path traversal and size validation.
- FastAPI health/readiness endpoints and processing-job API.
- Idempotency-key handling for processing requests.

## Run
Install dependencies with `python -m pip install -r requirements.txt`.
Start the service with `python run.py`. The service listens on `127.0.0.1:18020`.

## API
- GET /health
- GET /ready
- POST /v1/media/inspect
- POST /v1/media/thumbnail
- POST /v1/media/jobs
- GET /v1/media/jobs/{job_id}

## Processing disclosure
Default `MEDIA_TRANSCODER=mock` copies a file and does not encode media. Optional FFmpeg mode uses stream copy (`-c copy`), not codec conversion. Audio/video metadata extraction requires ffprobe. Video thumbnails require ffmpeg.

## Limitations
Jobs are in-memory, synchronous and not durable or distributed. No public upload endpoint is provided; files must already exist in MEDIA_ROOT. Benchmark assets are synthetic.
