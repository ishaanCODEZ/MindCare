"""Recovery Room session tracking endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.models.wellbeing import RecoverySession
from app.schemas.wellbeing import (
    RecoverySessionCreate,
    RecoverySessionResponse,
    RecoverySummaryResponse,
)

router = APIRouter(prefix="/recovery", tags=["Recovery Room"])


@router.get(
    "/sessions",
    response_model=RecoverySummaryResponse,
    summary="List completed Recovery Room sessions",
)
def list_recovery_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RecoverySummaryResponse:
    """Return the authenticated user's recovery session history and total calm minutes."""
    rows = db.scalars(
        select(RecoverySession)
        .where(RecoverySession.user_id == current_user.id)
        .order_by(RecoverySession.completed_at.desc())
    ).all()
    total_seconds = sum(item.duration_seconds for item in rows)
    return RecoverySummaryResponse(
        total_sessions=len(rows),
        total_minutes=total_seconds // 60,
        sessions=[RecoverySessionResponse.model_validate(row) for row in rows],
    )


@router.post(
    "/sessions",
    response_model=RecoverySessionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Record a completed Recovery Room session",
)
def log_recovery_session(
    payload: RecoverySessionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RecoverySessionResponse:
    """Persist a completed breathing, grounding, relaxation, or unclench session."""
    entry = RecoverySession(
        user_id=current_user.id,
        activity_type=payload.activity_type,
        technique_name=payload.technique_name.strip(),
        duration_seconds=payload.duration_seconds,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return RecoverySessionResponse.model_validate(entry)
