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

DATABASE_URL = os.getenv("DATABASE_URL", " ").strip() or None

