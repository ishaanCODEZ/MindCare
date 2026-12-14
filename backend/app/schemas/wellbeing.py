"""Pydantic schemas for Emotion Studio, Private Journal, Emotional Echo, Recovery, and Support."""

from __future__ import annotations

from datetime import datetime
from typing import Literal
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator

VALID_MOOD_IDS = {
    "anxious",
    "overwhelmed",
    "lonely",
    "low",
    "frustrated",
    "calm",
    "hopeful",
    "numb",
}


class CheckInCreate(BaseModel):
    """Create a mood check-in record."""

    mood_id: str = Field(min_length=1, max_length=32)
    intensity: int = Field(ge=1, le=5)
    note: str | None = Field(default=None, max_length=2000)
    recorded_at: datetime | None = None

    @field_validator("mood_id")
    @classmethod
    def validate_mood_id(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if cleaned not in VALID_MOOD_IDS:
            raise ValueError("Unsupported mood selection.")
        return cleaned

    @field_validator("note")
    @classmethod
    def clean_note(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class CheckInUpdate(BaseModel):
    """Update an existing user-owned mood check-in."""

    mood_id: str | None = Field(default=None, min_length=1, max_length=32)
    intensity: int | None = Field(default=None, ge=1, le=5)
    note: str | None = Field(default=None, max_length=2000)
    recorded_at: datetime | None = None

    @field_validator("mood_id")
    @classmethod
    def validate_mood_id(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip().lower()
        if cleaned not in VALID_MOOD_IDS:
            raise ValueError("Unsupported mood selection.")
        return cleaned

    @field_validator("note")
    @classmethod
    def clean_note(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class CheckInResponse(BaseModel):
    """Serialized mood check-in."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    mood_id: str
    intensity: int
    note: str | None
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime


class JournalCreate(BaseModel):
    """Create a private journal entry."""

    title: str | None = Field(default=None, max_length=140)
    content: str = Field(min_length=1, max_length=20000)
    mood_tag: str | None = Field(default=None, max_length=32)

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("content")
    @classmethod
    def clean_content(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Journal content must not be empty.")
        return cleaned

    @field_validator("mood_tag")
    @classmethod
    def validate_mood_tag(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        cleaned = value.strip().lower()
        if cleaned not in VALID_MOOD_IDS:
            raise ValueError("Unsupported mood tag.")
        return cleaned


class JournalUpdate(BaseModel):
    """Update an existing private journal entry."""

    title: str | None = Field(default=None, max_length=140)
    content: str | None = Field(default=None, min_length=1, max_length=20000)
    mood_tag: str | None = Field(default=None, max_length=32)

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("content")
    @classmethod
    def clean_content(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Journal content must not be empty.")
        return cleaned

    @field_validator("mood_tag")
    @classmethod
    def validate_mood_tag(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        cleaned = value.strip().lower()
        if cleaned not in VALID_MOOD_IDS:
            raise ValueError("Unsupported mood tag.")
        return cleaned


class JournalResponse(BaseModel):
    """Serialized private journal entry."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str | None
    content: str
    mood_tag: str | None
    is_private: bool
    created_at: datetime
    updated_at: datetime


class DailyTrendPoint(BaseModel):
    """Aggregated intensity point for Emotional Echo charts."""

    label: str
    date: str
    average_intensity: float
    count: int


class MoodDistributionItem(BaseModel):
    """Frequency and share for a single mood."""

    mood_id: str
    count: int
    percentage: float


class ThemeObservation(BaseModel):
    """Non-diagnostic recurring word/topic observation from explicit check-in notes."""

    theme: str
    mentions: int
    disclaimer: str


class InsightsResponse(BaseModel):
    """Emotional Echo analytics computed strictly from the authenticated user's records."""

    range: Literal["7d", "30d"]
    analytics_consent_enabled: bool
    total_checkins: int
    range_checkins: int
    most_common_mood: str | None
    average_intensity: float | None
    last_checkin_at: datetime | None
    insufficient_data: bool
    summary_note: str
    daily_trend: list[DailyTrendPoint]
    mood_distribution: list[MoodDistributionItem]
    recurring_themes: list[ThemeObservation]
    recent_reflections: list[CheckInResponse]


class RecoverySessionCreate(BaseModel):
    """Log a completed Recovery Room exercise."""

    activity_type: Literal["breathing", "grounding", "relaxation", "unclench"]
    technique_name: str = Field(min_length=1, max_length=80)
    duration_seconds: int = Field(ge=0, le=7200)
    notes: str | None = Field(default=None, max_length=500)


class RecoverySessionResponse(BaseModel):
    """Serialized Recovery Room session record."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    activity_type: str
    technique_name: str
    duration_seconds: int
    notes: str | None
    completed_at: datetime


class RecoverySummaryResponse(BaseModel):
    """User's recovery session history and totals."""

    total_sessions: int
    total_minutes: int
    sessions: list[RecoverySessionResponse]


class SupportResourceItem(BaseModel):
    """Honest, verified public/institutional support guidance entry."""

    id: str
    category: Literal["emergency", "institutional", "trusted_circle", "clinical_guidance"]
    title: str
    description: str
    contact_label: str
    phone_or_action: str | None = None
    verified_scope: str


class SupportResourcesResponse(BaseModel):
    """Human support guidance payload distinguishing AI from professional human care."""

    ai_vs_human_notice: str
    emergency_guidance: str
    resources: list[SupportResourceItem]
