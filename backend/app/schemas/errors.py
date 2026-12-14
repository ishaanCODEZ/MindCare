"""Standardized error response schema."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel


class ErrorResponse(BaseModel):
    """Consistent JSON structure for API error responses."""

    error: str
    detail: str | list[dict[str, Any]] | None = None
