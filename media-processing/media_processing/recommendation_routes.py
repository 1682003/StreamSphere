import os
from typing import Annotated

import jwt
from fastapi import APIRouter, Depends, Header, HTTPException, Query

from .recommendations import get_recommendations

router = APIRouter(prefix="/v1/recommendations", tags=["Recommendations"])


def authenticated_user(
    authorization: Annotated[str | None, Header()] = None,
):
    if not authorization:
        raise HTTPException(status_code=401, detail="Bearer token is required.")

    parts = authorization.split(None, 1)
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(status_code=401, detail="Invalid authorization header.")

    secret = os.getenv("JWT_ACCESS_SECRET", "")
    if len(secret) < 32:
        raise HTTPException(
            status_code=503,
            detail="Recommendation authentication is not configured.",
        )

    try:
        payload = jwt.decode(
            parts[1],
            secret,
            algorithms=["HS256"],
            issuer="streamsphere-api",
            audience="streamsphere-client",
            options={"require": ["exp", "iat", "sub", "iss", "aud"]},
        )
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=401,
            detail="Access token is invalid or expired.",
        ) from exc

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Token subject is missing.")

    return str(user_id)


@router.get("/me")
def recommendations_for_me(
    user_id: Annotated[str, Depends(authenticated_user)],
    limit: int = Query(default=10, ge=1, le=30),
):
    result = get_recommendations(user_id, limit)
    return {
        "data": result["items"],
        "meta": {
            "algorithm": result["algorithm"],
            "personalized": result["personalized"],
            "candidateCount": result["candidate_count"],
            "returned": len(result["items"]),
        },
    }
