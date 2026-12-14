"""SQLAlchemy 2.x ORM models for Inner Space — Seven Inner Worlds & My Inner Atlas."""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Any
import uuid

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.user import utc_now

if TYPE_CHECKING:
    from app.models.user import User


class InnerSpaceState(Base):
    """Per-user state for Seven Inner Worlds, optional 7-minute practice, audio & gratitude."""

    __tablename__ = "inner_space_states"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    last_chapter_id: Mapped[str] = mapped_column(String(40), nullable=False, default="muladhara")
    completed_chapters: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    audio_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    audio_preset: Mapped[str] = mapped_column(String(32), nullable=False, default="stillness")
    seven_min_sessions: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    gratitude_items: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )

    user: Mapped["User"] = relationship(back_populates="inner_space_state")


class InnerSpaceReflection(Base):
    """Saved chapter reflection or wisdom note in My Inner Atlas."""

    __tablename__ = "inner_space_reflections"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    chapter_id: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    prompt_question: Mapped[str] = mapped_column(String(240), nullable=False)
    reflection_text: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), index=True, nullable=False, default=utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )

    user: Mapped["User"] = relationship(back_populates="inner_space_reflections")
