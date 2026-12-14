"""Health check response schemas."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class DatabaseHealth(BaseModel):
    """Connectivity status of the backing PostgreSQL database."""

    status: Literal["connected", "disconnected"]
    dialect: str = Field(default="postgresql+psycopg")
    detail: str | None = Field(default=None)


class HealthResponse(BaseModel):
    """Top-level response payload returned by `/api/health`."""

    status: Literal["ok", "degraded"]
    service: str
    environment: str
    database: DatabaseHealth
