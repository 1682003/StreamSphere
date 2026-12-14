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

from .recommendation_routes import router as recommendation_router
app.include_router(recommendation_router)

