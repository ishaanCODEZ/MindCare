"""Server-side AI Companion endpoints with persistence, rate limiting, and safety guardrails."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.rate_limit import rate_limiter
from app.dependencies.auth import get_current_user
from app.models.companion import CompanionConversation, CompanionMessage
from app.models.user import User, utc_now
from app.schemas.companion import (
    CompanionStatusResponse,
    ConversationCreate,
    ConversationDetailResponse,
    ConversationResponse,
    MessageCreate,
    MessageExchangeResponse,
    MessageResponse,
)
from app.services.ai_companion import generate_companion_reply

router = APIRouter(prefix="/companion", tags=["AI Companion"])


@router.get("/status", response_model=CompanionStatusResponse, summary="Check AI provider status")
def companion_status(
    _current_user: User = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> CompanionStatusResponse:
    """Report honestly whether an external AI provider or Local reflection mode is active."""
    if settings.ai_configured:
        return CompanionStatusResponse(
            configured=True,
            mode="ai_provider",
            status_label=f"AI connected ({settings.ai_provider})",
            provider=settings.ai_provider,
            model=settings.ai_model,
            boundary_notice=(
                "MindCare Companion is a supportive reflection tool — not a doctor, psychologist, "
                "licensed therapist, diagnostic service, or crisis line."
            ),
        )
    return CompanionStatusResponse(
        configured=False,
        mode="local_reflection",
        status_label="Local reflection mode",
        provider="local_reflection_mode",
        model=None,
        boundary_notice=(
            "Local reflection mode is active using transparent rule-based prompts (no external AI model "
            "or paid API key required). Not a doctor, psychologist, licensed therapist, or crisis line."
        ),
    )


@router.get(
    "/conversations",
    response_model=list[ConversationResponse],
    summary="List user's Companion conversations",
)
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ConversationResponse]:
    """Return persistent Companion threads owned by the authenticated user."""
    rows = db.scalars(
        select(CompanionConversation)
        .where(CompanionConversation.user_id == current_user.id)
        .order_by(CompanionConversation.updated_at.desc())
    ).all()
    return [ConversationResponse.model_validate(row) for row in rows]


@router.post(
    "/conversations",
    response_model=ConversationResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Start a new Companion conversation",
)
def create_conversation(
    payload: ConversationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConversationResponse:
    """Create a persistent Companion conversation owned by the authenticated user."""
    conv = CompanionConversation(user_id=current_user.id, title=payload.title)
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return ConversationResponse.model_validate(conv)


@router.get(
    "/conversations/{conversation_id}",
    response_model=ConversationDetailResponse,
    summary="Get conversation and message history",
)
def get_conversation(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConversationDetailResponse:
    """Fetch a conversation and its ordered messages, strictly verifying ownership."""
    conv = db.scalar(
        select(CompanionConversation).where(
            CompanionConversation.id == conversation_id,
            CompanionConversation.user_id == current_user.id,
        )
    )
    if conv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    msgs = db.scalars(
        select(CompanionMessage)
        .where(
            CompanionMessage.conversation_id == conv.id,
            CompanionMessage.user_id == current_user.id,
        )
        .order_by(CompanionMessage.created_at.asc())
    ).all()
    return ConversationDetailResponse(
        conversation=ConversationResponse.model_validate(conv),
        messages=[MessageResponse.model_validate(m) for m in msgs],
    )


@router.delete(
    "/conversations/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a Companion conversation",
)
def delete_conversation(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete a conversation and its messages belonging to the authenticated user."""
    conv = db.scalar(
        select(CompanionConversation).where(
            CompanionConversation.id == conversation_id,
            CompanionConversation.user_id == current_user.id,
        )
    )
    if conv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    db.delete(conv)
    db.commit()


@router.post(
    "/conversations/{conversation_id}/messages",
    response_model=MessageExchangeResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Send a message and receive a supportive AI reply",
)
def send_message(
    conversation_id: uuid.UUID,
    payload: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageExchangeResponse:
    """Send a user turn, run safety & rate-limit checks, call AI provider, and persist both turns."""
    rate_limiter.check(f"ai:chat:{current_user.id}", settings.ai_rate_limit_per_minute)

    conv = db.scalar(
        select(CompanionConversation).where(
            CompanionConversation.id == conversation_id,
            CompanionConversation.user_id == current_user.id,
        )
    )
    if conv is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")

    prior_messages = db.scalars(
        select(CompanionMessage)
        .where(
            CompanionMessage.conversation_id == conv.id,
            CompanionMessage.user_id == current_user.id,
        )
        .order_by(CompanionMessage.created_at.asc())
    ).all()

    history = [{"role": m.role, "content": m.content} for m in prior_messages]
    history.append({"role": "user", "content": payload.content})

    reply_text, safety_flagged, provider_label = generate_companion_reply(
        history=history,
        settings=settings,
    )

    now = utc_now()
    user_msg = CompanionMessage(
        conversation_id=conv.id,
        user_id=current_user.id,
        role="user",
        content=payload.content,
        safety_flagged=safety_flagged,
        provider=None,
        created_at=now,
    )
    assistant_msg = CompanionMessage(
        conversation_id=conv.id,
        user_id=current_user.id,
        role="assistant",
        content=reply_text,
        safety_flagged=safety_flagged,
        provider=provider_label,
        created_at=now,
    )
    if conv.title == "New conversation" and not prior_messages:
        snippet = payload.content.strip().splitlines()[0]
        conv.title = (snippet[:57] + "...") if len(snippet) > 60 else snippet
    conv.updated_at = now

    db.add(user_msg)
    db.add(assistant_msg)
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)

    return MessageExchangeResponse(
        user_message=MessageResponse.model_validate(user_msg),
        assistant_message=MessageResponse.model_validate(assistant_msg),
    )
