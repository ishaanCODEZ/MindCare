"""Pydantic schemas for Inner Space — Seven Inner Worlds & My Inner Atlas."""

from __future__ import annotations

from datetime import datetime
from typing import Literal
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator

VALID_CHAPTER_IDS = {
    "muladhara",
    "svadhisthana",
    "manipura",
    "anahata",
    "vishuddha",
    "ajna",
    "sahasrara",
}

VALID_AUDIO_PRESETS = {"stillness", "breath", "rain", "drone"}


class GratitudeItem(BaseModel):
    """User-saved gratitude or intention note in Inner Space."""

    id: str = Field(min_length=1, max_length=64)
    text: str = Field(min_length=1, max_length=400)
    kind: Literal["gratitude", "purpose", "intention"] = "gratitude"
    created_at: str

    @field_validator("text")
    @classmethod
    def clean_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Note must not be empty.")
        return cleaned


class InnerSpaceUpdate(BaseModel):
    """Update user's Inner Space chapter progress, audio preferences, or gratitude list."""

    last_chapter_id: str | None = None
    completed_chapters: list[str] | None = None
    audio_enabled: bool | None = None
    audio_preset: str | None = None
    increment_seven_min: bool = False
    gratitude_items: list[GratitudeItem] | None = Field(default=None, max_length=50)

    @field_validator("last_chapter_id")
    @classmethod
    def validate_chapter(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip().lower()
        if cleaned not in VALID_CHAPTER_IDS:
            raise ValueError("Invalid Inner Space chapter.")
        return cleaned

    @field_validator("completed_chapters")
    @classmethod
    def validate_completed(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        unique: list[str] = []
        for item in value:
            cleaned = item.strip().lower()
            if cleaned not in VALID_CHAPTER_IDS:
                raise ValueError("Invalid Inner Space chapter in completed_chapters.")
            if cleaned not in unique:
                unique.append(cleaned)
        return unique

    @field_validator("audio_preset")
    @classmethod
    def validate_audio(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip().lower()
        if cleaned not in VALID_AUDIO_PRESETS:
            raise ValueError("Unsupported audio preset.")
        return cleaned


class InnerSpaceReflectionCreate(BaseModel):
    """Save a reflection to My Inner Atlas."""

    chapter_id: str
    prompt_question: str = Field(min_length=1, max_length=240)
    reflection_text: str = Field(min_length=1, max_length=4000)

    @field_validator("chapter_id")
    @classmethod
    def validate_chapter(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if cleaned not in VALID_CHAPTER_IDS:
            raise ValueError("Invalid Inner Space chapter.")
        return cleaned

    @field_validator("reflection_text")
    @classmethod
    def clean_reflection(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Reflection text must not be empty.")
        return cleaned


class InnerSpaceReflectionResponse(BaseModel):
    """Serialized Inner Atlas reflection."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    chapter_id: str
    prompt_question: str
    reflection_text: str
    created_at: datetime
    updated_at: datetime


class InnerSpaceStateResponse(BaseModel):
    """Full Inner Space state and saved reflections for the authenticated user."""

    last_chapter_id: str
    completed_chapters: list[str]
    audio_enabled: bool
    audio_preset: str
    seven_min_sessions: int
    gratitude_items: list[GratitudeItem]
    reflections: list[InnerSpaceReflectionResponse]
    updated_at: datetime
