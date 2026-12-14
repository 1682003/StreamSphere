import os
import traceback

checks = []

def check(name, fn):
    try:
        result = fn()
        checks.append((name, True, str(result)))
    except Exception:
        checks.append((name, False, traceback.format_exc()))

def check_config():
    from media_processing.config import DATABASE_URL
    assert DATABASE_URL, "DATABASE_URL not loaded"
    return "Database URL loaded without displaying credentials"

def check_app():
    from media_processing.api import app
    paths = sorted({route.path for route in app.routes})
    assert "/v1/recommendations/me" in paths, f"Recommendation endpoint missing: {paths}"
    return "FastAPI app imported; recommendation endpoint registered"

def check_scoring():
    from media_processing.recommendations import _score_candidate
    history = [
        {"category": "Nature", "content_type": "documentary"},
        {"category": "Nature", "content_type": "movie"},
    ]
    candidate = {"category": "Nature", "content_type": "documentary", "created_at": None}
    score, reasons = _score_candidate(candidate, history)
    assert score >= 20, f"Unexpected score: {score}"
    assert any("category" in reason.lower() for reason in reasons)
    return f"Scoring works; score={score}"

def check_router():
    from media_processing.recommendation_routes import router
    routes = [route.path for route in router.routes]
    assert "/v1/recommendations/me" in routes, f"Missing route: {routes}"
    return "Recommendation router imported"

check("Database configuration", check_config)
check("FastAPI app and route registration", check_app)
check("Recommendation scoring", check_scoring)
check("Recommendation router", check_router)

for name, passed, detail in checks:
    print(f"\n{'PASS' if passed else 'FAIL'}: {name}")
    print(detail)

print(f"\nDIAGNOSTIC SUMMARY: {sum(x[1] for x in checks)}/{len(checks)} passed")
if any(not x[1] for x in checks):
    raise SystemExit(1)
