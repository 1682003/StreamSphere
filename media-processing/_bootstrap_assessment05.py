from pathlib import Path

files = {
"requirements.txt": r"""
fastapi>=0.115,<1
uvicorn[standard]>=0.30,<1
pydantic>=2.8,<3
Pillow>=10.4,<12
pytest>=8.3,<9
httpx>=0.27,<1
""",
"media_processing/__init__.py": r'''"""StreamSphere media processing package."""''',
"media_processing/config.py": r'''
import os
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
MEDIA_ROOT = Path(os.getenv("MEDIA_ROOT", BASE / "data/media")).resolve()
THUMBNAIL_ROOT = Path(os.getenv("THUMBNAIL_ROOT", BASE / "data/thumbnails")).resolve()
PROCESSED_ROOT = Path(os.getenv("PROCESSED_ROOT", BASE / "data/processed")).resolve()
MAX_MEDIA_SIZE = int(os.getenv("MAX_MEDIA_SIZE", 100 * 1024 * 1024))
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".mp4", ".mov", ".mkv", ".mp3", ".wav"}

for folder in (MEDIA_ROOT, THUMBNAIL_ROOT, PROCESSED_ROOT):
    folder.mkdir(parents=True, exist_ok=True)
''',
"media_processing/schemas.py": r'''
from typing import Literal
from pydantic import BaseModel, Field

class InspectRequest(BaseModel):
    filename: str = Field(min_length=1, max_length=255)

class ThumbnailRequest(BaseModel):
    filename: str = Field(min_length=1, max_length=255)
    width: int = Field(default=640, ge=64, le=1920)
    height: int = Field(default=360, ge=64, le=1080)

class JobRequest(BaseModel):
    filename: str = Field(min_length=1, max_length=255)
    operation: Literal["transcode"] = "transcode"
    idempotency_key: str = Field(min_length=8, max_length=128)
''',
"media_processing/processor.py": r'''
import hashlib
import json
import shutil
import subprocess
from pathlib import Path
from PIL import Image, UnidentifiedImageError
from . import config

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

class MediaProcessingError(Exception):
    pass

def resolve_media_path(filename):
    if not filename or Path(filename).name != filename or "/" in filename or "\\" in filename:
        raise MediaProcessingError("Invalid media filename.")
    path = (config.MEDIA_ROOT / filename).resolve()
    try:
        path.relative_to(config.MEDIA_ROOT.resolve())
    except ValueError:
        raise MediaProcessingError("Media path escapes media root.")
    if not path.is_file():
        raise MediaProcessingError("Media file not found.")
    if path.stat().st_size > config.MAX_MEDIA_SIZE:
        raise MediaProcessingError("Media file exceeds size limit.")
    if path.suffix.lower() not in config.ALLOWED_EXTENSIONS:
        raise MediaProcessingError("Unsupported media extension.")
    return path

def sha256_file(path):
    digest = hashlib.sha256()
    with Path(path).open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()

def inspect_media(filename):
    path = resolve_media_path(filename)
    result = {"filename": path.name, "size_bytes": path.stat().st_size,
              "sha256": sha256_file(path), "extension": path.suffix.lower()}
    if path.suffix.lower() in IMAGE_EXTENSIONS:
        try:
            with Image.open(path) as image:
                image.verify()
            with Image.open(path) as image:
                result.update(media_type="image", width=image.width,
                              height=image.height, format=image.format)
            return result
        except (UnidentifiedImageError, OSError) as exc:
            raise MediaProcessingError(f"Invalid image: {exc}")
    ffprobe = shutil.which("ffprobe")
    if not ffprobe:
        raise MediaProcessingError("ffprobe is required for audio/video metadata.")
    try:
        output = subprocess.run(
            [ffprobe, "-v", "error", "-show_format", "-show_streams",
             "-of", "json", str(path)], capture_output=True, text=True,
            timeout=30, check=True
        )
        metadata = json.loads(output.stdout)
    except (subprocess.SubprocessError, ValueError) as exc:
        raise MediaProcessingError(f"Metadata extraction failed: {exc}")
    streams = metadata.get("streams", [])
    result.update(media_type="video" if any(s.get("codec_type") == "video" for s in streams) else "audio",
                  duration=metadata.get("format", {}).get("duration"), streams=streams)
    return result

def generate_thumbnail(filename, width=640, height=360):
    path = resolve_media_path(filename)
    output = config.THUMBNAIL_ROOT / f"{path.stem}_thumbnail.jpg"
    if path.suffix.lower() in IMAGE_EXTENSIONS:
        try:
            with Image.open(path) as source:
                image = source.convert("RGB")
                image.thumbnail((width, height))
                image.save(output, "JPEG", quality=85, optimize=True)
        except (UnidentifiedImageError, OSError) as exc:
            raise MediaProcessingError(f"Thumbnail generation failed: {exc}")
    else:
        ffmpeg = shutil.which("ffmpeg")
        if not ffmpeg:
            raise MediaProcessingError("ffmpeg is required for video thumbnails.")
        try:
            subprocess.run([ffmpeg, "-y", "-i", str(path), "-frames:v", "1",
                            "-vf", f"scale={width}:{height}:force_original_aspect_ratio=decrease",
                            str(output)], capture_output=True, text=True, timeout=60, check=True)
        except subprocess.SubprocessError as exc:
            raise MediaProcessingError(f"Video thumbnail failed: {exc}")
    with Image.open(output) as image:
        w, h = image.size
    return {"filename": output.name, "size_bytes": output.stat().st_size, "width": w, "height": h}

def transcode_media(filename):
    source = resolve_media_path(filename)
    output = config.PROCESSED_ROOT / f"{source.stem}_processed{source.suffix}"
    mode = __import__("os").getenv("MEDIA_TRANSCODER", "mock").lower()
    if mode == "ffmpeg":
        ffmpeg = shutil.which("ffmpeg")
        if not ffmpeg:
            raise MediaProcessingError("FFmpeg was selected but is unavailable.")
        try:
            subprocess.run([ffmpeg, "-y", "-i", str(source), "-c", "copy", str(output)],
                           capture_output=True, text=True, timeout=300, check=True)
        except subprocess.SubprocessError as exc:
            raise MediaProcessingError(f"FFmpeg processing failed: {exc}")
    else:
        shutil.copy2(source, output)
    return {"source": source.name, "output": output.name,
            "size_bytes": output.stat().st_size, "mode": mode}
''',
"media_processing/jobs.py": r'''
import threading
import uuid
from datetime import datetime, timezone
from .processor import transcode_media

class JobManager:
    def __init__(self):
        self.jobs = {}
        self.keys = {}
        self.lock = threading.Lock()

    def submit(self, filename, idempotency_key):
        with self.lock:
            if idempotency_key in self.keys:
                return self.jobs[self.keys[idempotency_key]].copy()
            job_id = str(uuid.uuid4())
            self.jobs[job_id] = {
                "job_id": job_id, "filename": filename, "status": "queued",
                "created_at": datetime.now(timezone.utc).isoformat(),
                "result": None, "error": None
            }
            self.keys[idempotency_key] = job_id
        self.execute(job_id)
        return self.get(job_id)

    def execute(self, job_id):
        with self.lock:
            self.jobs[job_id]["status"] = "processing"
            filename = self.jobs[job_id]["filename"]
        try:
            result = transcode_media(filename)
            with self.lock:
                self.jobs[job_id].update(status="completed", result=result)
        except Exception as exc:
            with self.lock:
                self.jobs[job_id].update(status="failed", error=str(exc))

    def get(self, job_id):
        with self.lock:
            item = self.jobs.get(job_id)
            return item.copy() if item else None

job_manager = JobManager()
''',
"media_processing/api.py": r'''
from fastapi import FastAPI, HTTPException
from .schemas import InspectRequest, ThumbnailRequest, JobRequest
from .processor import inspect_media, generate_thumbnail, MediaProcessingError
from .jobs import job_manager

app = FastAPI(title="StreamSphere Media Processing API", version="1.0.0")

@app.get("/health")
def health():
    return {"status": "healthy", "service": "streamsphere-media-processing"}

@app.get("/ready")
def ready():
    return {"status": "ready"}

@app.post("/v1/media/inspect")
def inspect(request: InspectRequest):
    try:
        return inspect_media(request.filename)
    except MediaProcessingError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

@app.post("/v1/media/thumbnail")
def thumbnail(request: ThumbnailRequest):
    try:
        return generate_thumbnail(request.filename, request.width, request.height)
    except MediaProcessingError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

@app.post("/v1/media/jobs", status_code=202)
def create_job(request: JobRequest):
    return job_manager.submit(request.filename, request.idempotency_key)

@app.get("/v1/media/jobs/{job_id}")
def get_job(job_id: str):
    item = job_manager.get(job_id)
    if not item:
        raise HTTPException(status_code=404, detail="Job not found.")
    return item
''',
"tests/test_media_processing.py": r'''
from PIL import Image
from fastapi.testclient import TestClient
from media_processing.api import app
from media_processing import processor, jobs
import pytest

client = TestClient(app)

@pytest.fixture
def media_root(tmp_path, monkeypatch):
    media, thumbs, processed = [tmp_path / x for x in ("media", "thumbs", "processed")]
    for folder in (media, thumbs, processed):
        folder.mkdir()
    monkeypatch.setattr(processor.config, "MEDIA_ROOT", media)
    monkeypatch.setattr(processor.config, "THUMBNAIL_ROOT", thumbs)
    monkeypatch.setattr(processor.config, "PROCESSED_ROOT", processed)
    Image.new("RGB", (320, 180), (40, 100, 180)).save(media / "sample.png")
    return media, thumbs, processed

def test_health():
    assert client.get("/health").json()["status"] == "healthy"

def test_ready():
    assert client.get("/ready").json()["status"] == "ready"

def test_inspect_image(media_root):
    data = client.post("/v1/media/inspect", json={"filename": "sample.png"}).json()
    assert data["media_type"] == "image" and data["width"] == 320
    assert len(data["sha256"]) == 64

def test_thumbnail(media_root):
    response = client.post("/v1/media/thumbnail", json={"filename": "sample.png"})
    assert response.status_code == 200
    assert (media_root[1] / "sample_thumbnail.jpg").is_file()

def test_missing_file(media_root):
    assert client.post("/v1/media/inspect", json={"filename": "missing.png"}).status_code == 400

def test_path_traversal(media_root):
    assert client.post("/v1/media/inspect", json={"filename": "../secret.png"}).status_code == 400

def test_unsupported_extension(media_root):
    assert client.post("/v1/media/inspect", json={"filename": "bad.exe"}).status_code == 400

def test_invalid_image(media_root):
    (media_root[0] / "broken.png").write_bytes(b"invalid")
    assert client.post("/v1/media/inspect", json={"filename": "broken.png"}).status_code == 400

def test_invalid_dimensions():
    response = client.post("/v1/media/thumbnail", json={"filename": "x.png", "width": 1})
    assert response.status_code == 422

def test_job_success(media_root, monkeypatch):
    monkeypatch.setattr(jobs, "transcode_media", lambda name: {"source": name})
    result = jobs.JobManager().submit("sample.png", "success-key-123")
    assert result["status"] == "completed"

def test_job_idempotency(monkeypatch):
    monkeypatch.setattr(jobs, "transcode_media", lambda name: {"source": name})
    manager = jobs.JobManager()
    a = manager.submit("sample.png", "same-key-1234")
    b = manager.submit("sample.png", "same-key-1234")
    assert a["job_id"] == b["job_id"]

def test_job_failure(monkeypatch):
    def fail(name):
        raise RuntimeError("simulated failure")
    monkeypatch.setattr(jobs, "transcode_media", fail)
    result = jobs.JobManager().submit("x.png", "failure-key-123")
    assert result["status"] == "failed"

def test_unknown_job():
    assert client.get("/v1/media/jobs/not-found").status_code == 404

def test_sha256_stable(media_root):
    path = media_root[0] / "sample.png"
    assert processor.sha256_file(path) == processor.sha256_file(path)

def test_mock_transcode(media_root, monkeypatch):
    monkeypatch.setenv("MEDIA_TRANSCODER", "mock")
    result = processor.transcode_media("sample.png")
    assert result["mode"] == "mock"
    assert (media_root[2] / "sample_processed.png").is_file()
''',
"benchmark.py": r'''
import json
import statistics
from time import perf_counter
from PIL import Image
from media_processing import processor

def main():
    sample = processor.config.MEDIA_ROOT / "benchmark_sample.png"
    Image.new("RGB", (1920, 1080), (40, 120, 180)).save(sample)
    timings = []
    for _ in range(20):
        start = perf_counter()
        processor.inspect_media(sample.name)
        timings.append((perf_counter() - start) * 1000)
    result = {
        "benchmark": "media_metadata_inspection",
        "iterations": len(timings),
        "mean_ms": round(statistics.mean(timings), 3),
        "median_ms": round(statistics.median(timings), 3),
        "min_ms": round(min(timings), 3),
        "max_ms": round(max(timings), 3),
        "asset": sample.name,
        "note": "Synthetic local image benchmark, not a production throughput claim."
    }
    with open("benchmark-results.json", "w", encoding="utf-8") as stream:
        json.dump(result, stream, indent=2)
    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()
''',
"run.py": r'''
import uvicorn
from media_processing.api import app

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=18020)
''',
"README.md": r'''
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
'''
}

for name, content in files.items():
    path = Path(name)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content.lstrip(), encoding="utf-8")

print(f"Created {len(files)} project files.")
for name in files:
    print(f"CREATED {name}")
