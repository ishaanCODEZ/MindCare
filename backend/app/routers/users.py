"""Authenticated user profile, onboarding, password change, export, and deletion routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.dependencies.auth import get_current_session, get_current_user
from app.models.user import User, UserSession
from app.routers.auth import clear_auth_cookies
from app.schemas.auth import (
    AuthMessageResponse,
    ChangePasswordRequest,
    DeleteAccountRequest,
    OnboardingRequest,
    ProfileUpdateRequest,
    UserPublic,
)
from app.services.auth import (
    change_user_password,
    complete_user_onboarding,
    delete_user_account,
    export_user_data,
    update_user_profile,
)

router = APIRouter(prefix="/users", tags=["Users & Privacy"])


@router.get("/me", response_model=UserPublic, summary="Get full user profile and preferences")
def get_my_profile(current_user: User = Depends(get_current_user)) -> UserPublic:
    """Return the authenticated user's profile, preferences, and consent flags."""
    return UserPublic.model_validate(current_user)


@router.patch("/me", response_model=UserPublic, summary="Update profile, theme, or privacy consent")
def patch_my_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserPublic:
    """Update editable fields for the authenticated user."""
    updated = update_user_profile(db, current_user, payload)
    return UserPublic.model_validate(updated)


@router.post("/me/onboarding", response_model=UserPublic, summary="Complete or skip onboarding")
def submit_onboarding(
    payload: OnboardingRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserPublic:
    """Save onboarding preferences and AI boundary acknowledgment."""
    updated = complete_user_onboarding(db, current_user, payload)
    return UserPublic.model_validate(updated)


@router.post(
    "/me/change-password",
    response_model=AuthMessageResponse,
    summary="Change account password",
)
def change_password(
    payload: ChangePasswordRequest,
    session_pair: tuple[User, UserSession] = Depends(get_current_session),
    db: Session = Depends(get_db),
) -> AuthMessageResponse:
    """Update password after verifying the current password; revoke other active sessions."""
    user, session = session_pair
    change_user_password(
        db,
        user=user,
        current_password=payload.current_password,
        new_password=payload.new_password,
        current_session_id=session.id,
    )
    return AuthMessageResponse(message="Password updated. Other active sessions were signed out.")


@router.get("/me/export", summary="Export all personal MindCare data")
def export_my_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    """Return a portable JSON export containing only the authenticated user's data."""
    return export_user_data(db, current_user)


@router.delete(
    "/me",
    response_model=AuthMessageResponse,
    summary="Permanently delete account and all personal records",
)
def delete_my_account(
    payload: DeleteAccountRequest,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthMessageResponse:
    """Verify password + DELETE confirmation, remove all user data, and clear cookies."""
    delete_user_account(db, user=current_user, password=payload.password)
    clear_auth_cookies(response, settings)
    return AuthMessageResponse(message="Your MindCare account and data have been permanently deleted.")
