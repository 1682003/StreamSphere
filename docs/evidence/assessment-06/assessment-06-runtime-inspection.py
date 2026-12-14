import os
from media_processing.api import app
from media_processing.recommendations import _score_candidate

print("DATABASE_URL configured:", bool(os.getenv("DATABASE_URL")))
print("JWT secret configured:", len(os.getenv("JWT_ACCESS_SECRET", "")) >= 32)
print("FastAPI title:", app.title)
print("FastAPI routes:")
for route in app.routes:
    methods = ",".join(sorted(getattr(route, "methods", []) or []))
    print(f"{methods:20s} {route.path}")

history = [
    {"category": "Nature", "content_type": "documentary"},
    {"category": "Nature", "content_type": "movie"},
]
candidate = {
    "category": "Nature",
    "content_type": "documentary",
    "created_at": None,
}
score, reasons = _score_candidate(candidate, history)
print("Category-match score:", score)
print("Category-match reason:", "; ".join(reasons))
assert score >= 20
assert any("category" in reason.lower() for reason in reasons)
