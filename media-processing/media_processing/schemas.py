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
