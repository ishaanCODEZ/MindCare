"""Health check service for verifying database connectivity."""

from __future__ import annotations

import logging

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.schemas.health import DatabaseHealth

logger = logging.getLogger(__name__)


def check_database_health(db: Session) -> DatabaseHealth:
    """Verify PostgreSQL connectivity by executing a lightweight `SELECT 1` probe."""
    try:
        db.execute(text("SELECT 1"))
        return DatabaseHealth(status="connected", dialect="postgresql+psycopg")
    except SQLAlchemyError as exc:
        # Log the error type only so credentials or connection strings are never exposed.
        logger.warning("Database health check failed (%s).", type(exc).__name__)
        return DatabaseHealth(
            status="disconnected",
            dialect="postgresql+psycopg",
            detail="PostgreSQL connection failed. Check DATABASE_URL and database availability.",
        )
