import traceback

failed = []

def run_check(name, fn):
    try:
        result = fn()
        print(f"PASS: {name} - {result}")
    except Exception:
        failed.append(name)
        print(f"FAIL: {name}")
        traceback.print_exc()

def check_app():
    from media_processing.api import app
    schema = app.openapi()
    paths = schema.get("paths", {})
    required = [
        "/health",
        "/ready",
        "/v1/media/inspect",
        "/v1/media/thumbnail",
        "/v1/media/jobs",
        "/v1/recommendations/me",
    ]
    missing = [path for path in required if path not in paths]
    if missing:
        raise AssertionError(f"Missing API paths: {missing}")
    return f"{len(paths)} OpenAPI paths registered"

def check_router():
    from media_processing.recommendation_routes import router
    paths = [route.path for route in router.routes if hasattr(route, "path")]
    if "/v1/recommendations/me" not in paths:
        raise AssertionError(f"Router paths: {paths}")
    return "Recommendation endpoint registered"

def check_scoring():
    from media_processing.recommendations import _score_candidate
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
    if score < 20 or not reasons:
        raise AssertionError(f"Unexpected result: {score}, {reasons}")
    return f"Scoring verified: {score}"

run_check("FastAPI application and OpenAPI routes", check_app)
run_check("Recommendation router", check_router)
run_check("Recommendation scoring", check_scoring)

print(f"SUMMARY: {3-len(failed)}/3 passed")
if failed:
    raise SystemExit(1)
