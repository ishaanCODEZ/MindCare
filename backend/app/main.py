"""FastAPI application factory, middleware, security headers, error handlers, and routers."""

from __future__ import annotations

import logging

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.middleware.trustedhost import TrustedHostMiddleware

from app.core.config import Settings, get_settings
from app.routers import (
    auth,
    checkins,
    companion,
    health,
    inner_space,
    insights,
    journal,
    recovery,
    support,
    users,
)
from app.schemas.errors import ErrorResponse

logger = logging.getLogger(__name__)


def configure_logging(debug: bool) -> None:
    """Configure root logging level for local and production runs."""
    level = logging.DEBUG if debug else logging.INFO
    logging.basicConfig(
        level=level,
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )


def register_exception_handlers(app: FastAPI) -> None:
    """Attach structured JSON exception handlers without exposing secrets or private notes."""

    @app.exception_handler(StarletteHTTPException)
    async def http_exception_handler(
        _request: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        body = ErrorResponse(error="http_error", detail=str(exc.detail))
        return JSONResponse(status_code=exc.status_code, content=body.model_dump())

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        sanitized = [
            {
                "loc": list(err.get("loc", ())),
                "msg": err.get("msg", "Invalid input"),
                "type": err.get("type", "value_error"),
            }
            for err in exc.errors()
        ]
        body = ErrorResponse(error="validation_error", detail=sanitized)
        return JSONResponse(status_code=422, content=body.model_dump())

    @app.exception_handler(SQLAlchemyError)
    async def sqlalchemy_exception_handler(
        _request: Request, exc: SQLAlchemyError
    ) -> JSONResponse:
        logger.error("Unhandled database error (%s).", type(exc).__name__)
        body = ErrorResponse(
            error="database_error",
            detail="A database error occurred. Please try again later.",
        )
        return JSONResponse(status_code=500, content=body.model_dump())

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(
        _request: Request, exc: Exception
    ) -> JSONResponse:
        logger.exception("Unhandled server exception (%s).", type(exc).__name__)
        body = ErrorResponse(
            error="internal_server_error",
            detail="An unexpected server error occurred.",
        )
        return JSONResponse(status_code=500, content=body.model_dump())


def create_app(settings_override: Settings | None = None) -> FastAPI:
    """Create and configure the MindCare FastAPI application."""
    settings = settings_override or get_settings()
    configure_logging(settings.debug)

    app = FastAPI(
        title=settings.app_name,
        version="0.2.0",
        description="MindCare full-stack API (FastAPI + PostgreSQL 19 + SQLAlchemy 2.x + Alembic).",
        debug=settings.debug,
    )

    if settings.trusted_hosts and settings.trusted_hosts != ["*"]:
        app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.trusted_hosts)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-CSRF-Token"],
    )

    @app.middleware("http")
    async def add_security_headers(request: Request, call_next) -> Response:  # type: ignore[no-untyped-def]
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return response

    register_exception_handlers(app)

    for router in (
        health.router,
        auth.router,
        users.router,
        checkins.router,
        journal.router,
        insights.router,
        companion.router,
        recovery.router,
        support.router,
        inner_space.router,
    ):
        app.include_router(router, prefix=settings.api_prefix)

    @app.get("/", tags=["Root"], summary="Service metadata")
    def read_root() -> dict[str, str]:
        """Return basic service links for quick discovery."""
        health_path = f"{settings.api_prefix}/health" if settings.api_prefix else "/health"
        return {
            "service": settings.app_name,
            "environment": settings.app_env,
            "health": health_path,
            "docs": "/docs",
        }

    return app


app = create_app()
