"""Inner Space — Seven Inner Worlds & My Inner Atlas persistence endpoints."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user
from app.models.inner_space import InnerSpaceReflection, InnerSpaceState
from app.models.user import User
from app.schemas.inner_space import (
    GratitudeItem,
    InnerSpaceReflectionCreate,
    InnerSpaceReflectionResponse,
    InnerSpaceStateResponse,
    InnerSpaceUpdate,
)

router = APIRouter(prefix="/inner-space", tags=["Inner Space"])


def _get_or_create_state(db: Session, user: User) -> InnerSpaceState:
    state = db.get(InnerSpaceState, user.id)
    if state is None:
        state = InnerSpaceState(
            user_id=user.id,
            last_chapter_id="muladhara",
            completed_chapters=[],
            audio_enabled=False,
            audio_preset="stillness",
            seven_min_sessions=0,
            gratitude_items=[],
        )
        db.add(state)
        db.commit()
        db.refresh(state)
    return state


def _serialize_state(db: Session, user: User, state: InnerSpaceState) -> InnerSpaceStateResponse:
    reflections = db.scalars(
        select(InnerSpaceReflection)
        .where(InnerSpaceReflection.user_id == user.id)
        .order_by(InnerSpaceReflection.created_at.desc())
    ).all()
    gratitude_models = [GratitudeItem.model_validate(item) for item in (state.gratitude_items or [])]
    return InnerSpaceStateResponse(
        last_chapter_id=state.last_chapter_id,
        completed_chapters=list(state.completed_chapters or []),
        audio_enabled=state.audio_enabled,
        audio_preset=state.audio_preset,
        seven_min_sessions=state.seven_min_sessions,
        gratitude_items=gratitude_models,
        reflections=[InnerSpaceReflectionResponse.model_validate(r) for r in reflections],
        updated_at=state.updated_at,
    )


@router.get("", response_model=InnerSpaceStateResponse, summary="Get user's Inner Space & Inner Atlas")
def get_inner_space(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InnerSpaceStateResponse:
    """Return Inner Space state, completed chapters, gratitude notes, and Atlas reflections."""
    state = _get_or_create_state(db, current_user)
    return _serialize_state(db, current_user, state)


@router.patch("", response_model=InnerSpaceStateResponse, summary="Update Inner Space state")
def update_inner_space(
    payload: InnerSpaceUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InnerSpaceStateResponse:
    """Persist chapter exploration, audio preference, gratitude notes, or 7-minute practice."""
    state = _get_or_create_state(db, current_user)
    if payload.last_chapter_id is not None:
        state.last_chapter_id = payload.last_chapter_id
    if payload.completed_chapters is not None:
        state.completed_chapters = payload.completed_chapters
    if payload.audio_enabled is not None:
        state.audio_enabled = payload.audio_enabled
    if payload.audio_preset is not None:
        state.audio_preset = payload.audio_preset
    if payload.increment_seven_min:
        state.seven_min_sessions = (state.seven_min_sessions or 0) + 1
    if payload.gratitude_items is not None:
        state.gratitude_items = [item.model_dump() for item in payload.gratitude_items]

    db.commit()
    db.refresh(state)
    return _serialize_state(db, current_user, state)


@router.post(
    "/reflections",
    response_model=InnerSpaceReflectionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Save a reflection in My Inner Atlas",
)
def create_inner_space_reflection(
    payload: InnerSpaceReflectionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InnerSpaceReflectionResponse:
    """Persist a chapter reflection to the user's Inner Atlas."""
    _get_or_create_state(db, current_user)
    entry = InnerSpaceReflection(
        user_id=current_user.id,
        chapter_id=payload.chapter_id,
        prompt_question=payload.prompt_question.strip(),
        reflection_text=payload.reflection_text,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return InnerSpaceReflectionResponse.model_validate(entry)


@router.delete(
    "/reflections/{reflection_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an Inner Atlas reflection",
)
def delete_inner_space_reflection(
    reflection_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete a reflection owned by the authenticated user."""
    entry = db.scalar(
        select(InnerSpaceReflection).where(
            InnerSpaceReflection.id == reflection_id,
            InnerSpaceReflection.user_id == current_user.id,
        )
    )
    if entry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reflection not found.")
    db.delete(entry)
    db.commit()
