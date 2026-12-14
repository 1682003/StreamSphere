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
