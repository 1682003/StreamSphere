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
