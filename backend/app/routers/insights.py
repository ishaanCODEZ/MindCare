"""Emotional Echo analytics endpoints."""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.wellbeing import InsightsResponse
from app.services.insights import compute_emotional_echo

router = APIRouter(prefix="/insights", tags=["Emotional Echo"])


@router.get("", response_model=InsightsResponse, summary="Get Emotional Echo analytics")
def read_insights(
    range: Literal["7d", "30d"] = Query(default="7d"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InsightsResponse:
    """Compute non-diagnostic Emotional Echo insights from the user's check-ins."""
    return compute_emotional_echo(db, user=current_user, range_key=range)
