"""Pydantic schemas for server-side AI Companion conversations and messages."""

from __future__ import annotations

from datetime import datetime
from typing import Literal
import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator


class CompanionStatusResponse(BaseModel):
    """Honest runtime status of the server-side AI Companion provider."""

    configured: bool
    mode: Literal["ai_provider", "local_reflection"]
    status_label: str
    provider: str | None
    model: str | None
    boundary_notice: str


class ConversationCreate(BaseModel):
    """Create a new persistent Companion conversation."""

    title: str = Field(default="New conversation", min_length=1, max_length=120)

    @field_validator("title")
    @classmethod
    def clean_title(cls, value: str) -> str:
        cleaned = value.strip()
        return cleaned or "New conversation"


class MessageCreate(BaseModel):
    """Send a user message into a Companion conversation."""

    content: str = Field(min_length=1, max_length=4000)

    @field_validator("content")
    @classmethod
    def clean_content(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message must not be empty.")
        return cleaned


class MessageResponse(BaseModel):
    """Serialized conversation turn."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    conversation_id: uuid.UUID
    role: Literal["user", "assistant"]
    content: str
    safety_flagged: bool
    provider: str | None
    created_at: datetime


class ConversationResponse(BaseModel):
    """Conversation summary list item."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    created_at: datetime
    updated_at: datetime


class ConversationDetailResponse(BaseModel):
    """Conversation metadata with ordered message history."""

    conversation: ConversationResponse
    messages: list[MessageResponse]


class MessageExchangeResponse(BaseModel):
    """User message + assistant reply returned after sending a message."""

    user_message: MessageResponse
    assistant_message: MessageResponse
