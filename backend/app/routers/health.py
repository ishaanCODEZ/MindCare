"""Health check API endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.schemas.health import HealthResponse
from app.services.health import check_database_health

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    responses={
        status.HTTP_503_SERVICE_UNAVAILABLE: {
            "model": HealthResponse,
            "description": "API is running, but the PostgreSQL connection check failed.",
        }
    },
    summary="Check API and database health",
)
def read_health(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> HealthResponse | JSONResponse:
    """Report API readiness and actual PostgreSQL connectivity."""
    db_health = check_database_health(db)
    is_connected = db_health.status == "connected"
    payload = HealthResponse(
        status="ok" if is_connected else "degraded",
        service=settings.app_name,
        environment=settings.app_env,
        database=db_health,
    )
    if not is_connected:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=payload.model_dump(),
        )
    return payload
