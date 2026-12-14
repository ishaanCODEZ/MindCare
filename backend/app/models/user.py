"""SQLAlchemy 2.x ORM models for user accounts, sessions, and password reset tokens."""

from __future__ import annotations

from datetime import date, datetime, timezone
from typing import TYPE_CHECKING
import uuid

from sqlalchemy import JSON, Boolean, Date, DateTime, ForeignKey, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.companion import CompanionConversation
    from app.models.inner_space import InnerSpaceReflection, InnerSpaceState
    from app.models.wellbeing import EmotionCheckIn, JournalEntry, RecoverySession


def utc_now() -> datetime:
    """Return timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)


class User(Base):
    """Registered MindCare account with age-safeguarding, onboarding, and privacy preferences."""

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    display_name: Mapped[str] = mapped_column(String(64), nullable=False)

    date_of_birth: Mapped[date] = mapped_column(Date, nullable=False)
    is_minor: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    guardian_consent_confirmed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    guardian_email: Mapped[str | None] = mapped_column(String(320), nullable=True)
    terms_accepted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    # Profile, onboarding, theme & explicit privacy preferences
    theme_preference: Mapped[str] = mapped_column(String(24), nullable=False, default="ember")
    onboarding_completed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    wellbeing_goals: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    preferred_check_in_focus: Mapped[str | None] = mapped_column(String(64), nullable=True)
    ai_boundary_acknowledged: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    privacy_analytics_consent: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    counsellor_share_consent: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )

    sessions: Mapped[list["UserSession"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    reset_tokens: Mapped[list["PasswordResetToken"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    checkins: Mapped[list["EmotionCheckIn"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    journal_entries: Mapped[list["JournalEntry"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    companion_conversations: Mapped[list["CompanionConversation"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    recovery_sessions: Mapped[list["RecoverySession"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    inner_space_state: Mapped["InnerSpaceState | None"] = relationship(
        back_populates="user", cascade="all, delete-orphan", uselist=False
    )
    inner_space_reflections: Mapped[list["InnerSpaceReflection"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class UserSession(Base):
    """Server-side session record backed by an HTTP-only cookie."""

    __tablename__ = "user_sessions"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True, nullable=False)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    user_agent: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)

    user: Mapped[User] = relationship(back_populates="sessions")


class PasswordResetToken(Base):
    """Expiring, single-use password reset token stored exclusively as a SHA-256 hash."""

    __tablename__ = "password_reset_tokens"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True, nullable=False)
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utc_now)

    user: Mapped[User] = relationship(back_populates="reset_tokens")
