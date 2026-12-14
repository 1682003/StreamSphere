from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException
from .config import DATABASE_URL


def _connect():
    if not DATABASE_URL:
        raise HTTPException(
            status_code=503,
            detail="Recommendation database is not configured.",
        )

    try:
        import psycopg
        from psycopg.rows import dict_row
        return psycopg.connect(DATABASE_URL, row_factory=dict_row)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Recommendation database is unavailable.",
        ) from exc


def _score_candidate(candidate: dict[str, Any], history: list[dict[str, Any]]):
    score = 0.0
    reasons = []

    watched_categories = {}
    watched_types = {}

    for item in history:
        category = (item.get("category") or "").casefold()
        content_type = (item.get("content_type") or "").casefold()
        if category:
            watched_categories[category] = watched_categories.get(category, 0) + 1
        if content_type:
            watched_types[content_type] = watched_types.get(content_type, 0) + 1

    category = (candidate.get("category") or "").casefold()
    content_type = (candidate.get("content_type") or "").casefold()

    if category and category in watched_categories:
        score += min(50, watched_categories[category] * 15)
        reasons.append("Matches categories you have watched")

    if content_type and content_type in watched_types:
        score += min(15, watched_types[content_type] * 5)
        reasons.append("Matches your viewing format")

    created_at = candidate.get("created_at")
    if created_at:
        if created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=timezone.utc)
        age_days = max(
            0,
            (datetime.now(timezone.utc) - created_at).total_seconds() / 86400,
        )
        freshness = max(0, 20 - min(20, age_days / 7))
        score += freshness
        if freshness >= 10:
            reasons.append("Recently added")

    if not reasons:
        reasons.append("Recently published catalog pick")

    return round(score, 2), reasons


def get_recommendations(user_id: str, limit: int = 10):
    with _connect() as connection:
        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT c.id, c.category, c.content_type
                  FROM watch_history wh
                  JOIN content c ON c.id = wh.content_id
                 WHERE wh.user_id = %s
                ORDER BY wh.updated_at DESC
                 LIMIT 100
                """,
                (user_id,),
            )
            history = cursor.fetchall()

            cursor.execute(
                """
                SELECT c.id, c.title, c.description, c.category,
                       c.content_type, c.release_year, c.duration_seconds,
                       c.poster_url, c.created_at
                  FROM content c
                 WHERE c.status = 'published'
                   AND NOT EXISTS (
                       SELECT 1
                         FROM watch_history wh
                        WHERE wh.user_id = %s
                          AND wh.content_id = c.id
                   )
                ORDER BY c.created_at DESC
                LIMIT 500
                """,
                (user_id,),
            )
            candidates = cursor.fetchall()

    ranked = []
    for candidate in candidates:
        score, reasons = _score_candidate(candidate, history)
        ranked.append({
            "content": candidate,
            "score": score,
            "reasons": reasons,
        })

    ranked.sort(
        key=lambda item: (
            item["score"],
            item["content"].get("created_at") or datetime.min.replace(
                tzinfo=timezone.utc
            ),
            str(item["content"]["id"]),
        ),
        reverse=True,
    )

    return {
        "items": ranked[:limit],
        "algorithm": "watch-history-category-and-recency-v1",
        "personalized": bool(history),
        "candidate_count": len(candidates),
    }
