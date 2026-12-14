"""Application settings loaded from environment variables via Pydantic Settings."""

from __future__ import annotations

from functools import lru_cache
import json
from pathlib import Path
from typing import Annotated, Any, Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
DEFAULT_ENV_FILE = BACKEND_DIR / ".env"


class Settings(BaseSettings):
    """Typed runtime configuration for the MindCare API."""

    model_config = SettingsConfigDict(
        env_file=DEFAULT_ENV_FILE,
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = Field(default="MindCare API", description="Human-readable service name.")
    app_env: str = Field(default="development", description="Runtime environment name.")
    debug: bool = Field(default=False, description="Enable verbose debug behavior.")
    api_prefix: str = Field(default="/api", description="Base URL prefix for API routers.")

    database_url: str = Field(
        default="postgresql+psycopg://postgres:CHANGE_ME@localhost:5432/mindcare_db",
        description="SQLAlchemy PostgreSQL connection URL using the psycopg 3 driver.",
    )
    db_pool_size: int = Field(default=5, ge=1, le=50)
    db_max_overflow: int = Field(default=10, ge=0, le=50)
    db_echo: bool = Field(default=False)

    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:5173"],
        description="Allowed CORS origins for browser clients.",
    )
    trusted_hosts: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["*"],
        description="Allowed Host headers enforced by TrustedHostMiddleware.",
    )
    frontend_url: str = Field(
        default="http://localhost:5173",
        description="Public frontend URL used when constructing password reset links.",
    )

    # HTTP-only session cookie & CSRF configuration
    session_cookie_name: str = Field(default="mindcare_session", min_length=3, max_length=64)
    csrf_cookie_name: str = Field(default="mindcare_csrf", min_length=3, max_length=64)
    session_ttl_hours: int = Field(default=168, ge=1, le=720)
    cookie_secure: bool = Field(
        default=False,
        description="Set True in production HTTPS; False only for local HTTP development.",
    )
    cookie_samesite: Literal["lax", "strict", "none"] = Field(default="lax")
    csrf_enabled: bool = Field(default=True)

    # Rate limits (requests per 60s window)
    auth_rate_limit_per_minute: int = Field(default=20, ge=1, le=600)
    ai_rate_limit_per_minute: int = Field(default=20, ge=1, le=300)

    # Expiring single-use password reset token configuration
    reset_token_ttl_minutes: int = Field(default=20, ge=5, le=120)

    # Optional outbound SMTP configuration for password recovery emails
    smtp_host: str | None = Field(default=None)
    smtp_port: int = Field(default=587, ge=1, le=65535)
    smtp_user: str | None = Field(default=None)
    smtp_password: str | None = Field(default=None)
    smtp_from: str | None = Field(default=None)
    smtp_use_tls: bool = Field(default=True)

    # Server-side AI Companion provider configuration
    ai_provider: Literal["openai", "gemini", "openai_compatible"] = Field(default="openai")
    ai_api_key: str | None = Field(default=None)
    ai_model: str = Field(default="gpt-4o-mini")
    ai_base_url: str | None = Field(default=None)

    @field_validator("api_prefix")
    @classmethod
    def normalize_api_prefix(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            return ""
        if not cleaned.startswith("/"):
            cleaned = f"/{cleaned}"
        return cleaned.rstrip("/")

    @field_validator("frontend_url")
    @classmethod
    def normalize_frontend_url(cls, value: str) -> str:
        return value.strip().rstrip("/")

    @field_validator("database_url")
    @classmethod
    def validate_database_url(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("DATABASE_URL must not be empty.")
        if cleaned.startswith("postgres://"):
            cleaned = f"postgresql+psycopg://{cleaned[len('postgres://'):]}"
        elif cleaned.startswith("postgresql://"):
            cleaned = f"postgresql+psycopg://{cleaned[len('postgresql://'):]}"
        if not cleaned.startswith("postgresql+psycopg://"):
            raise ValueError(
                "DATABASE_URL must be a PostgreSQL URL (prefer 'postgresql+psycopg://...')."
            )
        return cleaned

    @field_validator("cors_origins", "trusted_hosts", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: Any) -> list[str]:
        if value is None or value == "":
            return ["http://localhost:5173"]
        if isinstance(value, str):
            stripped = value.strip()
            if stripped.startswith("["):
                parsed = json.loads(stripped)
                if not isinstance(parsed, list):
                    raise ValueError("CORS_ORIGINS JSON value must be a list of strings.")
                return [str(item).strip() for item in parsed if str(item).strip()]
            return [item.strip() for item in stripped.split(",") if item.strip()]
        if isinstance(value, list):
            return [str(item).strip() for item in value if str(item).strip()]
        raise ValueError("CORS_ORIGINS must be a list or comma-separated string.")

    @property
    def smtp_configured(self) -> bool:
        """Return True only when an SMTP host and sender address are configured."""
        return bool(self.smtp_host and self.smtp_from)

    @property
    def ai_configured(self) -> bool:
        """Return True only when a non-empty server-side AI API key is configured."""
        return bool(self.ai_api_key and self.ai_api_key.strip())


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
