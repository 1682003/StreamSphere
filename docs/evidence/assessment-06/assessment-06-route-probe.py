import traceback

try:
    from media_processing.api import app
    print("FASTAPI IMPORT: PASS")
    for route in app.routes:
        print(getattr(route, "methods", None), route.path)
except Exception:
    print("FASTAPI IMPORT: FAIL")
    traceback.print_exc()

try:
    from media_processing.recommendation_routes import router
    print("RECOMMENDATION ROUTER: PASS")
    for route in router.routes:
        print(getattr(route, "methods", None), route.path)
except Exception:
    print("RECOMMENDATION ROUTER: FAIL")
    traceback.print_exc()
