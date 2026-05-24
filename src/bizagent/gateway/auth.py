import time
from typing import Optional

import jwt
from fastapi import Header, HTTPException, Request

from bizagent.config import settings

ALGORITHM = "HS256"


def create_token(user_id: str, roles: Optional[list[str]] = None, expires_in: int = 3600) -> str:
    payload = {
        "sub": user_id,
        "roles": roles or ["user"],
        "iat": int(time.time()),
        "exp": int(time.time()) + expires_in,
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def auth_dependency(
    request: Request,
    authorization: str = Header(None),
) -> dict:
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header required")

    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Bearer token required")

    payload = decode_token(token)

    request.state.user_id = payload.get("sub", "anonymous")
    request.state.roles = payload.get("roles", [])

    return payload


def require_role(*roles: str):
    async def role_check(request: Request) -> bool:
        user_roles = getattr(request.state, "roles", [])
        if not any(r in user_roles for r in roles):
            raise HTTPException(status_code=403, detail=f"Requires role: {roles}")
        return True

    return role_check
