"""Emotion Studio check-in endpoints backed by PostgreSQL with strict ownership."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User, utc_now
from app.models.wellbeing import EmotionCheckIn
from app.schemas.wellbeing import CheckInCreate, CheckInResponse, CheckInUpdate

router = APIRouter(prefix="/checkins", tags=["Emotion Studio"])


@router.get("", response_model=list[CheckInResponse], summary="List user mood check-ins")
def list_checkins(
    days: int | None = Query(default=None, ge=1, le=365),
    mood_id: str | None = Query(default=None, max_length=32),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[CheckInResponse]:
    """Return the authenticated user's mood check-ins ordered newest-first."""
    stmt = select(EmotionCheckIn).where(EmotionCheckIn.user_id == current_user.id)
    if days is not None:
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)
        stmt = stmt.where(EmotionCheckIn.recorded_at >= cutoff)
    if mood_id:
        stmt = stmt.where(EmotionCheckIn.mood_id == mood_id.strip().lower())
    stmt = stmt.order_by(EmotionCheckIn.recorded_at.desc(), EmotionCheckIn.created_at.desc())
    rows = db.scalars(stmt).all()
    return [CheckInResponse.model_validate(row) for row in rows]


@router.post(
    "",
    response_model=CheckInResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Save a new mood check-in",
)
def create_checkin(
    payload: CheckInCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CheckInResponse:
    """Create a user-owned emotional check-in."""
    entry = EmotionCheckIn(
        user_id=current_user.id,
        mood_id=payload.mood_id,
        intensity=payload.intensity,
        note=payload.note,
        recorded_at=payload.recorded_at or utc_now(),
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return CheckInResponse.model_validate(entry)


@router.patch(
    "/{checkin_id}",
    response_model=CheckInResponse,
    summary="Edit an existing mood check-in",
)
def update_checkin(
    checkin_id: uuid.UUID,
    payload: CheckInUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CheckInResponse:
    """Edit an existing check-in belonging exclusively to the authenticated user."""
    entry = db.scalar(
        select(EmotionCheckIn).where(
            EmotionCheckIn.id == checkin_id,
            EmotionCheckIn.user_id == current_user.id,
        )
    )
    if entry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Check-in not found.")

    if payload.mood_id is not None:
        entry.mood_id = payload.mood_id
    if payload.intensity is not None:
        entry.intensity = payload.intensity
    if "note" in payload.model_fields_set:
        entry.note = payload.note
    if payload.recorded_at is not None:
        entry.recorded_at = payload.recorded_at
    db.commit()
    db.refresh(entry)
    return CheckInResponse.model_validate(entry)


@router.delete(
    "/{checkin_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a mood check-in",
)
def delete_checkin(
    checkin_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete a check-in owned by the authenticated user."""
    entry = db.scalar(
        select(EmotionCheckIn).where(
            EmotionCheckIn.id == checkin_id,
            EmotionCheckIn.user_id == current_user.id,
        )
    )
    if entry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Check-in not found.")
    db.delete(entry)
    db.commit()
