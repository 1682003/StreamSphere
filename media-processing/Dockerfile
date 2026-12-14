FROM python:3.12-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    MEDIA_ROOT=/app/data/media \
    THUMBNAIL_ROOT=/app/data/thumbnails \
    PROCESSED_ROOT=/app/data/processed
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system app \
    && useradd --system --gid app --home-dir /app app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY --chown=app:app media_processing ./media_processing
COPY --chown=app:app run.py ./
RUN mkdir -p /app/data/media /app/data/thumbnails /app/data/processed \
    && chown -R app:app /app/data
USER app
EXPOSE 18020
HEALTHCHECK --interval=20s --timeout=5s --start-period=20s --retries=5 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:18020/health', timeout=3)"
CMD ["uvicorn", "media_processing.api:app", "--host", "0.0.0.0", "--port", "18020"]
