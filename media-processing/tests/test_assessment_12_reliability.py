from media_processing.jobs import JobManager


def test_failed_transcoding_job_is_recorded_and_does_not_duplicate(monkeypatch):
    calls = []

    def failing_transcode(filename):
        calls.append(filename)
        raise RuntimeError("synthetic transcoding failure")

    monkeypatch.setattr("media_processing.jobs.transcode_media", failing_transcode)

    manager = JobManager()
    first = manager.submit("synthetic-failure.mp4", "assessment12-failure-key")

    assert first["status"] == "failed"
    assert first["error"] == "synthetic transcoding failure"
    assert first["filename"] == "synthetic-failure.mp4"

    second = manager.submit("synthetic-failure.mp4", "assessment12-failure-key")

    assert second["job_id"] == first["job_id"]
    assert second["status"] == "failed"
    assert len(calls) == 1


def test_distinct_idempotency_keys_create_distinct_jobs(monkeypatch):
    monkeypatch.setattr(
        "media_processing.jobs.transcode_media",
        lambda filename: {"output": f"processed/{filename}"}
    )

    manager = JobManager()
    first = manager.submit("first.mp4", "assessment12-key-one")
    second = manager.submit("second.mp4", "assessment12-key-two")

    assert first["job_id"] != second["job_id"]
    assert first["status"] == "completed"
    assert second["status"] == "completed"