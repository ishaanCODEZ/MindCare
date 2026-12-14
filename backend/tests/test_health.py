"""Tests for FastAPI foundation, configuration, CORS, error handling, and `/api/health`."""

from __future__ import annotations

from collections.abc import Generator

from fastapi.testclient import TestClient
import pytest
from sqlalchemy.exc import OperationalError

from app.core.config import Settings
from app.core.database import get_db
from app.main import create_app


class _HealthySession:
    """Minimal mock SQLAlchemy session whose `execute` succeeds."""

    def execute(self, _statement: object) -> int:
        return 1


class _BrokenSession:
    """Minimal mock SQLAlchemy session whose `execute` simulates a DB outage."""

    def execute(self, _statement: object) -> None:
        raise OperationalError("SELECT 1", {}, Exception("connection refused"))


def _override_healthy_db() -> Generator[_HealthySession, None, None]:
    yield _HealthySession()


def _override_broken_db() -> Generator[_BrokenSession, None, None]:
    yield _BrokenSession()


def test_root_endpoint() -> None:
    app = create_app(Settings(_env_file=None))
    client = TestClient(app)

    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "MindCare API"
    assert data["health"] == "/api/health"
    assert data["docs"] == "/docs"


def test_health_connected() -> None:
    app = create_app(Settings(_env_file=None))
    app.dependency_overrides[get_db] = _override_healthy_db
    client = TestClient(app)

    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "MindCare API",
        "environment": "development",
        "database": {
            "status": "connected",
            "dialect": "postgresql+psycopg",
            "detail": None,
        },
    }


def test_health_disconnected_returns_503_without_leaking_credentials() -> None:
    secret_url = "postgresql+psycopg://postgres:super_secret_pw@localhost:5432/mindcare"
    app = create_app(Settings(_env_file=None, database_url=secret_url))
    app.dependency_overrides[get_db] = _override_broken_db
    client = TestClient(app)

    response = client.get("/api/health")
    assert response.status_code == 503
    body = response.json()
    assert body["status"] == "degraded"
    assert body["database"]["status"] == "disconnected"
    assert "super_secret_pw" not in response.text
    assert secret_url not in response.text


def test_cors_allows_local_vite_origin() -> None:
    app = create_app(Settings(_env_file=None))
    client = TestClient(app)

    allowed = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert allowed.status_code == 200
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"

    disallowed = client.options(
        "/api/health",
        headers={
            "Origin": "https://untrusted.example.com",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert "access-control-allow-origin" not in disallowed.headers


def test_http_404_uses_structured_error_format() -> None:
    app = create_app(Settings(_env_file=None))
    client = TestClient(app)

    response = client.get("/api/nonexistent")
    assert response.status_code == 404
    assert response.json() == {"error": "http_error", "detail": "Not Found"}


def test_settings_validation() -> None:
    cfg = Settings(
        _env_file=None,
        api_prefix="api/",
        cors_origins="http://localhost:5173, http://127.0.0.1:5173",
        trusted_hosts="mindcare-api.onrender.com,localhost",
    )
    assert cfg.api_prefix == "/api"
    assert cfg.cors_origins == ["http://localhost:5173", "http://127.0.0.1:5173"]
    assert cfg.trusted_hosts == ["mindcare-api.onrender.com", "localhost"]

    neon_cfg = Settings(
        _env_file=None,
        database_url="postgresql://user:pass@ep-cool-host.neon.tech/neondb?sslmode=require",
    )
    assert neon_cfg.database_url.startswith("postgresql+psycopg://")
    assert "sslmode=require" in neon_cfg.database_url

    legacy_cfg = Settings(
        _env_file=None,
        database_url="postgres://user:pass@ep-cool-host.neon.tech/neondb?sslmode=require",
    )
    assert legacy_cfg.database_url.startswith("postgresql+psycopg://")

    with pytest.raises(ValueError, match="PostgreSQL URL"):
        Settings(_env_file=None, database_url="sqlite:///./invalid.db")


def test_trusted_host_middleware_blocks_unlisted_host() -> None:
    app = create_app(Settings(_env_file=None, trusted_hosts=["api.mindcare.example"]))
    client = TestClient(app)

    blocked = client.get("/", headers={"Host": "evil.example.com"})
    assert blocked.status_code == 400

    allowed = client.get("/", headers={"Host": "api.mindcare.example"})
    assert allowed.status_code == 200
