"""Authentication API routes backed by PostgreSQL, Argon2id, HTTP-only cookies, and CSRF."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.rate_limit import rate_limiter
from app.core.security import generate_opaque_token
from app.dependencies.auth import enforce_csrf, get_current_user
from app.models.user import User
from app.schemas.auth import (
    AuthMessageResponse,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserPublic,
)
from app.services.auth import (
    authenticate_user,
    consume_password_reset,
    create_password_reset,
    create_user_session,
    register_user,
    revoke_session_by_token,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def set_auth_cookies(response: Response, raw_token: str, settings: Settings) -> None:
    """Attach HTTP-only session cookie and CSRF token (cookie + exposed header)."""
    max_age = settings.session_ttl_hours * 3600
    csrf_token = generate_opaque_token(24)
    response.set_cookie(
        key=settings.session_cookie_name,
        value=raw_token,
        max_age=max_age,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )
    response.set_cookie(
        key=settings.csrf_cookie_name,
        value=csrf_token,
        max_age=max_age,
        httponly=False,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )
    response.headers["X-CSRF-Token"] = csrf_token


def clear_auth_cookies(response: Response, settings: Settings) -> None:
    """Remove session and CSRF cookies from the client."""
    response.delete_cookie(
        key=settings.session_cookie_name,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )
    response.delete_cookie(
        key=settings.csrf_cookie_name,
        httponly=False,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )


@router.post(
    "/register",
    response_model=UserPublic,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new MindCare account",
)
def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> UserPublic:
    """Create a user account, verify age consent, and issue an HTTP-only session cookie."""
    rate_limiter.check(f"auth:register:{_client_ip(request)}", settings.auth_rate_limit_per_minute)
    user = register_user(db, payload)
    raw_token, _session = create_user_session(
        db,
        user=user,
        settings=settings,
        user_agent=request.headers.get("user-agent"),
    )
    set_auth_cookies(response, raw_token, settings)
    return UserPublic.model_validate(user)


@router.post(
    "/login",
    response_model=UserPublic,
    summary="Sign in with email and password",
)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> UserPublic:
    """Authenticate credentials against Argon2id hash and set an HTTP-only session cookie."""
    rate_limiter.check(f"auth:login:{_client_ip(request)}", settings.auth_rate_limit_per_minute)
    user = authenticate_user(db, payload.email, payload.password)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    raw_token, _session = create_user_session(
        db,
        user=user,
        settings=settings,
        user_agent=request.headers.get("user-agent"),
    )
    set_auth_cookies(response, raw_token, settings)
    return UserPublic.model_validate(user)


@router.post(
    "/logout",
    response_model=AuthMessageResponse,
    summary="Sign out and revoke the current session",
)
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthMessageResponse:
    """Revoke the server-side session record and clear session/CSRF cookies."""
    enforce_csrf(request, settings)
    raw_token = request.cookies.get(settings.session_cookie_name)
    revoke_session_by_token(db, raw_token)
    clear_auth_cookies(response, settings)
    return AuthMessageResponse(message="Signed out successfully.")


@router.get(
    "/me",
    response_model=UserPublic,
    summary="Get the currently authenticated user",
)
def read_me(
    request: Request,
    response: Response,
    current_user: User = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> UserPublic:
    """Return the authenticated user's profile and echo/refresh CSRF token for cross-origin SPAs."""
    csrf_token = request.cookies.get(settings.csrf_cookie_name)
    if not csrf_token:
        csrf_token = generate_opaque_token(24)
        response.set_cookie(
            key=settings.csrf_cookie_name,
            value=csrf_token,
            max_age=settings.session_ttl_hours * 3600,
            httponly=False,
            secure=settings.cookie_secure,
            samesite=settings.cookie_samesite,
            path="/",
        )
    response.headers["X-CSRF-Token"] = csrf_token
    return UserPublic.model_validate(current_user)


@router.post(
    "/forgot-password",
    response_model=AuthMessageResponse,
    summary="Request a password reset token",
)
def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthMessageResponse:
    """Create a single-use expiring reset token and dispatch email if SMTP is configured."""
    rate_limiter.check(f"auth:forgot:{_client_ip(request)}", settings.auth_rate_limit_per_minute)
    email_sent_via_smtp = create_password_reset(db, payload.email, settings)
    if email_sent_via_smtp:
        message = (
            "If an account exists for that email address, recovery instructions have been sent."
        )
    else:
        message = (
            "Recovery request recorded, but outbound email delivery (SMTP) is not configured "
            "in this environment so no email was sent."
        )
    return AuthMessageResponse(
        message=message,
        email_delivery_configured=email_sent_via_smtp,
    )


@router.post(
    "/reset-password",
    response_model=AuthMessageResponse,
    summary="Complete password reset with a single-use token",
)
def reset_password(
    payload: ResetPasswordRequest,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthMessageResponse:
    """Consume a single-use reset token, update the password, and revoke active sessions."""
    consume_password_reset(db, payload.token, payload.new_password)
    clear_auth_cookies(response, settings)
    return AuthMessageResponse(message="Your password has been updated. Please sign in.")
