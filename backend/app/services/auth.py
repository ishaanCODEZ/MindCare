"""Authentication, session management, onboarding, profile, and account lifecycle logic."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.security import (
    generate_opaque_token,
    hash_password,
    hash_token,
    password_needs_rehash,
    verify_password,
)
from app.models.companion import CompanionConversation
from app.models.inner_space import InnerSpaceReflection, InnerSpaceState
from app.models.user import PasswordResetToken, User, UserSession, utc_now
from app.models.wellbeing import EmotionCheckIn, JournalEntry, RecoverySession
from app.schemas.auth import (
    OnboardingRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    calculate_age,
)
from app.services.email import send_password_reset_email


def _as_utc(dt: datetime) -> datetime:
    """Normalize naive datetimes (e.g. SQLite test fixtures) to UTC."""
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def register_user(db: Session, payload: RegisterRequest) -> User:
    """Create a new user account with Argon2id password hash and age safeguarding."""
    existing = db.scalar(select(User).where(User.email == payload.email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    age = calculate_age(payload.date_of_birth)
    is_minor = age < 18
    now = utc_now()

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        display_name=payload.display_name,
        date_of_birth=payload.date_of_birth,
        is_minor=is_minor,
        guardian_consent_confirmed=payload.guardian_consent_confirmed if is_minor else False,
        guardian_email=payload.guardian_email if is_minor else None,
        terms_accepted_at=now,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    """Verify user credentials against Argon2id hash and upgrade hash if needed."""
    user = db.scalar(select(User).where(User.email == email))
    if user is None or not user.is_active:
        return None
    if not verify_password(password, user.password_hash):
        return None
    if password_needs_rehash(user.password_hash):
        user.password_hash = hash_password(password)
        db.commit()
        db.refresh(user)
    return user


def create_user_session(
    db: Session,
    *,
    user: User,
    settings: Settings,
    user_agent: str | None = None,
) -> tuple[str, UserSession]:
    """Create a persistent server-side session and return `(raw_cookie_token, session)`."""
    raw_token = generate_opaque_token(48)
    now = utc_now()
    session = UserSession(
        user_id=user.id,
        token_hash=hash_token(raw_token),
        expires_at=now + timedelta(hours=settings.session_ttl_hours),
        user_agent=user_agent[:255] if user_agent else None,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return raw_token, session


def get_active_session_user(db: Session, raw_token: str | None) -> tuple[User, UserSession] | None:
    """Resolve an active, unrevoked, unexpired session cookie to `(User, UserSession)`."""
    if not raw_token:
        return None
    token_digest = hash_token(raw_token)
    session = db.scalar(
        select(UserSession).where(
            UserSession.token_hash == token_digest,
            UserSession.revoked_at.is_(None),
        )
    )
    if session is None:
        return None

    if _as_utc(session.expires_at) <= utc_now():
        session.revoked_at = utc_now()
        db.commit()
        return None

    user = db.get(User, session.user_id)
    if user is None or not user.is_active:
        return None
    return user, session


def revoke_session_by_token(db: Session, raw_token: str | None) -> None:
    """Revoke a single session by its raw cookie token if present."""
    if not raw_token:
        return
    token_digest = hash_token(raw_token)
    db.execute(
        update(UserSession)
        .where(UserSession.token_hash == token_digest, UserSession.revoked_at.is_(None))
        .values(revoked_at=utc_now())
    )
    db.commit()


def create_password_reset(db: Session, email: str, settings: Settings) -> bool:
    """Create an expiring, single-use password reset token if the account exists."""
    user = db.scalar(select(User).where(User.email == email, User.is_active.is_(True)))
    if user is None:
        return settings.smtp_configured

    now = utc_now()
    db.execute(
        update(PasswordResetToken)
        .where(PasswordResetToken.user_id == user.id, PasswordResetToken.used_at.is_(None))
        .values(used_at=now)
    )

    raw_token = generate_opaque_token(32)
    reset_record = PasswordResetToken(
        user_id=user.id,
        token_hash=hash_token(raw_token),
        expires_at=now + timedelta(minutes=settings.reset_token_ttl_minutes),
    )
    db.add(reset_record)
    db.commit()

    return send_password_reset_email(
        recipient_email=user.email,
        display_name=user.display_name,
        raw_token=raw_token,
        settings=settings,
    )


def consume_password_reset(db: Session, raw_token: str, new_password: str) -> None:
    """Verify an expiring single-use token, update password hash, and revoke active sessions."""
    now = utc_now()
    token_digest = hash_token(raw_token)

    reset_record = db.scalar(
        select(PasswordResetToken).where(PasswordResetToken.token_hash == token_digest)
    )
    if reset_record is None or reset_record.used_at is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link is invalid or has already been used.",
        )

    if _as_utc(reset_record.expires_at) <= now:
        reset_record.used_at = now
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link has expired. Please request a new one.",
        )

    user = db.get(User, reset_record.user_id)
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link is invalid.",
        )

    user.password_hash = hash_password(new_password)
    reset_record.used_at = now
    db.execute(
        update(UserSession)
        .where(UserSession.user_id == user.id, UserSession.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    db.commit()


def update_user_profile(db: Session, user: User, payload: ProfileUpdateRequest) -> User:
    """Update editable user profile, theme preference, and privacy settings."""
    if payload.display_name is not None:
        user.display_name = payload.display_name
    if payload.theme_preference is not None:
        user.theme_preference = payload.theme_preference
    if payload.wellbeing_goals is not None:
        user.wellbeing_goals = payload.wellbeing_goals
    if payload.preferred_check_in_focus is not None:
        user.preferred_check_in_focus = payload.preferred_check_in_focus.strip() or None
    if payload.privacy_analytics_consent is not None:
        user.privacy_analytics_consent = payload.privacy_analytics_consent
    if payload.counsellor_share_consent is not None:
        user.counsellor_share_consent = payload.counsellor_share_consent
    db.commit()
    db.refresh(user)
    return user


def complete_user_onboarding(db: Session, user: User, payload: OnboardingRequest) -> User:
    """Save onboarding preferences (including optional skip) and AI limitation acknowledgment."""
    if not payload.ai_boundary_acknowledged:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Please acknowledge MindCare's non-clinical AI boundaries before entering.",
        )
    if payload.display_name:
        user.display_name = payload.display_name
    if not payload.skipped_optional:
        user.wellbeing_goals = payload.wellbeing_goals
        user.preferred_check_in_focus = (
            payload.preferred_check_in_focus.strip() if payload.preferred_check_in_focus else None
        )
    user.privacy_analytics_consent = payload.privacy_analytics_consent
    user.ai_boundary_acknowledged = True
    user.onboarding_completed = True
    db.commit()
    db.refresh(user)
    return user


def change_user_password(
    db: Session,
    *,
    user: User,
    current_password: str,
    new_password: str,
    current_session_id: object,
) -> None:
    """Verify current password, update Argon2id hash, and revoke other active sessions."""
    if not verify_password(current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Current password is incorrect.",
        )
    user.password_hash = hash_password(new_password)
    db.execute(
        update(UserSession)
        .where(
            UserSession.user_id == user.id,
            UserSession.id != current_session_id,
            UserSession.revoked_at.is_(None),
        )
        .values(revoked_at=utc_now())
    )
    db.commit()


def export_user_data(db: Session, user: User) -> dict[str, object]:
    """Export all user-owned MindCare records in a portable JSON structure."""
    checkins = db.scalars(
        select(EmotionCheckIn)
        .where(EmotionCheckIn.user_id == user.id)
        .order_by(EmotionCheckIn.recorded_at.desc())
    ).all()
    journals = db.scalars(
        select(JournalEntry)
        .where(JournalEntry.user_id == user.id)
        .order_by(JournalEntry.created_at.desc())
    ).all()
    conversations = db.scalars(
        select(CompanionConversation)
        .where(CompanionConversation.user_id == user.id)
        .order_by(CompanionConversation.updated_at.desc())
    ).all()
    recovery = db.scalars(
        select(RecoverySession)
        .where(RecoverySession.user_id == user.id)
        .order_by(RecoverySession.completed_at.desc())
    ).all()
    inner_state = db.get(InnerSpaceState, user.id)
    inner_reflections = db.scalars(
        select(InnerSpaceReflection)
        .where(InnerSpaceReflection.user_id == user.id)
        .order_by(InnerSpaceReflection.created_at.desc())
    ).all()

    return {
        "exported_at": utc_now().isoformat(),
        "account": {
            "id": str(user.id),
            "email": user.email,
            "display_name": user.display_name,
            "is_minor": user.is_minor,
            "theme_preference": user.theme_preference,
            "wellbeing_goals": user.wellbeing_goals,
            "privacy_analytics_consent": user.privacy_analytics_consent,
            "counsellor_share_consent": user.counsellor_share_consent,
            "created_at": user.created_at.isoformat(),
        },
        "emotion_checkins": [
            {
                "id": str(c.id),
                "mood_id": c.mood_id,
                "intensity": c.intensity,
                "note": c.note,
                "recorded_at": c.recorded_at.isoformat(),
            }
            for c in checkins
        ],
        "journal_entries": [
            {
                "id": str(j.id),
                "title": j.title,
                "content": j.content,
                "mood_tag": j.mood_tag,
                "created_at": j.created_at.isoformat(),
                "updated_at": j.updated_at.isoformat(),
            }
            for j in journals
        ],
        "companion_conversations": [
            {
                "id": str(conv.id),
                "title": conv.title,
                "messages": [
                    {
                        "role": msg.role,
                        "content": msg.content,
                        "safety_flagged": msg.safety_flagged,
                        "created_at": msg.created_at.isoformat(),
                    }
                    for msg in conv.messages
                ],
            }
            for conv in conversations
        ],
        "recovery_sessions": [
            {
                "id": str(r.id),
                "activity_type": r.activity_type,
                "technique_name": r.technique_name,
                "duration_seconds": r.duration_seconds,
                "completed_at": r.completed_at.isoformat(),
            }
            for r in recovery
        ],
        "inner_space": {
            "state": {
                "last_chapter_id": inner_state.last_chapter_id if inner_state else "muladhara",
                "completed_chapters": inner_state.completed_chapters if inner_state else [],
                "seven_min_sessions": inner_state.seven_min_sessions if inner_state else 0,
                "gratitude_items": inner_state.gratitude_items if inner_state else [],
            },
            "reflections": [
                {
                    "id": str(ref.id),
                    "chapter_id": ref.chapter_id,
                    "prompt_question": ref.prompt_question,
                    "reflection_text": ref.reflection_text,
                    "created_at": ref.created_at.isoformat(),
                }
                for ref in inner_reflections
            ],
        },
    }


def delete_user_account(db: Session, *, user: User, password: str) -> None:
    """Verify user password and permanently delete account and all owned records."""
    if not verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Password verification failed. Account was not deleted.",
        )
    db.delete(user)
    db.commit()
