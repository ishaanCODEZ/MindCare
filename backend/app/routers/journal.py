"""Private Journal endpoints with strict per-user ownership and zero content logging."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User, utc_now
from app.models.wellbeing import JournalEntry
from app.schemas.wellbeing import JournalCreate, JournalResponse, JournalUpdate

router = APIRouter(prefix="/journal", tags=["Private Journal"])


@router.get("", response_model=list[JournalResponse], summary="List and filter private journal entries")
def list_journal_entries(
    q: str | None = Query(default=None, max_length=120),
    mood_tag: str | None = Query(default=None, max_length=32),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[JournalResponse]:
    """Return journal entries owned strictly by the authenticated user."""
    stmt = select(JournalEntry).where(JournalEntry.user_id == current_user.id)
    if mood_tag and mood_tag.strip():
        stmt = stmt.where(JournalEntry.mood_tag == mood_tag.strip().lower())
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                JournalEntry.content.ilike(pattern),
                JournalEntry.title.ilike(pattern),
            )
        )
    stmt = stmt.order_by(JournalEntry.created_at.desc())
    rows = db.scalars(stmt).all()
    return [JournalResponse.model_validate(row) for row in rows]


@router.get("/export", summary="Export private journal entries as JSON")
def export_journal(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    """Export only the authenticated user's journal entries."""
    rows = db.scalars(
        select(JournalEntry)
        .where(JournalEntry.user_id == current_user.id)
        .order_by(JournalEntry.created_at.desc())
    ).all()
    return {
        "exported_at": utc_now().isoformat(),
        "entries": [JournalResponse.model_validate(r).model_dump(mode="json") for r in rows],
    }


@router.post(
    "",
    response_model=JournalResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a private journal entry",
)
def create_journal_entry(
    payload: JournalCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JournalResponse:
    """Create a new private journal entry for the authenticated user."""
    entry = JournalEntry(
        user_id=current_user.id,
        title=payload.title,
        content=payload.content,
        mood_tag=payload.mood_tag,
        is_private=True,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return JournalResponse.model_validate(entry)


@router.patch(
    "/{entry_id}",
    response_model=JournalResponse,
    summary="Edit a private journal entry",
)
def update_journal_entry(
    entry_id: uuid.UUID,
    payload: JournalUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JournalResponse:
    """Update a journal entry owned strictly by the authenticated user."""
    entry = db.scalar(
        select(JournalEntry).where(
            JournalEntry.id == entry_id,
            JournalEntry.user_id == current_user.id,
        )
    )
    if entry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found.")

    if "title" in payload.model_fields_set:
        entry.title = payload.title
    if payload.content is not None:
        entry.content = payload.content
    if "mood_tag" in payload.model_fields_set:
        entry.mood_tag = payload.mood_tag
    db.commit()
    db.refresh(entry)
    return JournalResponse.model_validate(entry)


@router.delete(
    "/{entry_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a private journal entry",
)
def delete_journal_entry(
    entry_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete a journal entry owned by the authenticated user."""
    entry = db.scalar(
        select(JournalEntry).where(
            JournalEntry.id == entry_id,
            JournalEntry.user_id == current_user.id,
        )
    )
    if entry is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal entry not found.")
    db.delete(entry)
    db.commit()
