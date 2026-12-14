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
