import os
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import jwt
from fastapi.testclient import TestClient

from media_processing.api import app
import media_processing.recommendation_routes as recommendation_routes

SECRET = "assessment06-test-secret-value-at-least-32-characters"
os.environ["JWT_ACCESS_SECRET"] = SECRET

client = TestClient(app)


def make_token(user_id=None):
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {
            "sub": user_id or str(uuid4()),
            "iat": now,
            "exp": now + timedelta(minutes=10),
            "iss": "streamsphere-api",
            "aud": "streamsphere-client",
        },
        SECRET,
        algorithm="HS256",
    )


def test_recommendations_requires_authentication():
    response = client.get("/v1/recommendations/me")
    assert response.status_code == 401


def test_recommendations_rejects_invalid_token():
    response = client.get(
        "/v1/recommendations/me",
        headers={"Authorization": "Bearer invalid.token.value"},
    )
    assert response.status_code == 401


def test_recommendations_rejects_invalid_limit():
    response = client.get(
        "/v1/recommendations/me?limit=100",
        headers={"Authorization": f"Bearer {make_token()}"},
    )
    assert response.status_code == 422


def test_recommendations_returns_ranked_results(monkeypatch):
    user_id = str(uuid4())
    fixture = {
        "items": [
            {
                "content": {
                    "id": str(uuid4()),
                    "title": "Recommended Documentary",
                    "category": "Nature",
                    "content_type": "documentary",
                },
                "score": 45.0,
                "reasons": ["Matches categories you have watched"],
            }
        ],
        "algorithm": "watch-history-category-and-recency-v1",
        "personalized": True,
        "candidate_count": 1,
    }

    monkeypatch.setattr(
        recommendation_routes,
        "get_recommendations",
        lambda requested_user, limit: fixture
        if requested_user == user_id and limit == 5
        else {"items": [], "algorithm": "test", "personalized": False,
              "candidate_count": 0},
    )

    response = client.get(
        "/v1/recommendations/me?limit=5",
        headers={"Authorization": f"Bearer {make_token(user_id)}"},
    )

    assert response.status_code == 200
    assert response.json()["meta"]["personalized"] is True
    assert response.json()["meta"]["returned"] == 1
    assert response.json()["data"][0]["content"]["title"] == "Recommended Documentary"


def test_recommendations_uses_fallback_for_new_user(monkeypatch):
    fixture = {
        "items": [],
        "algorithm": "watch-history-category-and-recency-v1",
        "personalized": False,
        "candidate_count": 0,
    }
    monkeypatch.setattr(
        recommendation_routes,
        "get_recommendations",
        lambda user_id, limit: fixture,
    )

    response = client.get(
        "/v1/recommendations/me",
        headers={"Authorization": f"Bearer {make_token()}"},
    )

    assert response.status_code == 200
    assert response.json()["meta"]["personalized"] is False
