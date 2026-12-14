"""Authentication, CSRF, and rate-limit dependencies."""

from __future__ import annotations

import secrets

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.models.user import User, UserSession
from app.services.auth import get_active_session_user

UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}


def enforce_csrf(request: Request, settings: Settings) -> None:
    """Validate Origin/Referer and double-submit CSRF token for cookie-authenticated mutations."""
    if not settings.csrf_enabled or request.method not in UNSAFE_METHODS:
        return

    origin = request.headers.get("origin")
    if origin:
        allowed = set(settings.cors_origins) | {settings.frontend_url, "http://testserver"}
        if origin.rstrip("/") not in {item.rstrip("/") for item in allowed}:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cross-origin request blocked by CSRF protection.",
            )

    session_cookie = request.cookies.get(settings.session_cookie_name)
    csrf_cookie = request.cookies.get(settings.csrf_cookie_name)
    if session_cookie and csrf_cookie:
        header_token = request.headers.get("x-csrf-token")
        if not header_token or not secrets.compare_digest(header_token, csrf_cookie):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Invalid or missing CSRF token.",
            )


def get_current_session(
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> tuple[User, UserSession]:
    """Return `(User, UserSession)` after validating cookie auth and CSRF on mutations."""
    enforce_csrf(request, settings)
    raw_token = request.cookies.get(settings.session_cookie_name)
    resolved = get_active_session_user(db, raw_token)
    if resolved is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    return resolved


def get_current_user(
    session_pair: tuple[User, UserSession] = Depends(get_current_session),
) -> User:
    """Return the authenticated user or raise HTTP 401 when unauthenticated/expired."""
    user, _session = session_pair
    return user
