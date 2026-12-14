"""Tests for MindCare authentication, Argon2 hashing, cookies, CSRF, age consent, and recovery."""

from __future__ import annotations

from collections.abc import Generator
from datetime import date, timedelta

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import Settings
from app.core.database import Base, get_db
from app.core.security import generate_opaque_token, hash_token
from app.main import create_app
from app.models.user import PasswordResetToken, User, UserSession, utc_now


@pytest.fixture()
def db_session_factory() -> sessionmaker[Session]:
    """Create an isolated in-memory SQLAlchemy database with all tables."""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    return sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


@pytest.fixture()
def auth_client(
    db_session_factory: sessionmaker[Session],
) -> Generator[tuple[TestClient, sessionmaker[Session]], None, None]:
    """Provide a FastAPI TestClient wired to the isolated test DB session."""
    settings = Settings(_env_file=None, cookie_secure=False)
    app = create_app(settings)

    def _override_db() -> Generator[Session, None, None]:
        db = db_session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_db
    with TestClient(app) as client:
        yield client, db_session_factory


def csrf_headers(client: TestClient) -> dict[str, str]:
    token = client.cookies.get("mindcare_csrf") or ""
    return {"X-CSRF-Token": token}


def _adult_dob() -> str:
    today = date.today()
    return date(today.year - 21, today.month, min(today.day, 28)).isoformat()


def _minor_dob() -> str:
    today = date.today()
    return date(today.year - 15, today.month, min(today.day, 28)).isoformat()


def _under_13_dob() -> str:
    today = date.today()
    return date(today.year - 11, today.month, min(today.day, 28)).isoformat()


def test_register_hashes_password_with_argon2_and_sets_httponly_cookie(
    auth_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, session_factory = auth_client

    res = client.post(
        "/api/auth/register",
        json={
            "display_name": "Ishaan",
            "email": "Ishaan@Example.com",
            "password": "StrongPassword123",
            "date_of_birth": _adult_dob(),
            "terms_accepted": True,
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["email"] == "ishaan@example.com"
    assert data["display_name"] == "Ishaan"
    assert data["is_minor"] is False
    assert "password" not in data
    assert "password_hash" not in data

    set_cookie_header = res.headers.get("set-cookie", "").lower()
    assert "mindcare_session=" in set_cookie_header
    assert "httponly" in set_cookie_header
    assert client.cookies.get("mindcare_csrf")

    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == "ishaan@example.com"

    with session_factory() as db:
        user = db.scalar(select(User).where(User.email == "ishaan@example.com"))
        assert user is not None
        assert user.password_hash.startswith("$argon2id$")
        assert user.password_hash != "StrongPassword123"


def test_register_duplicate_email_rejected(
    auth_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, _ = auth_client
    payload = {
        "display_name": "Asha",
        "email": "asha@example.com",
        "password": "ValidPassword1",
        "date_of_birth": _adult_dob(),
        "terms_accepted": True,
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    second = client.post("/api/auth/register", json={**payload, "email": "ASHA@example.com"})
    assert second.status_code == 409


def test_under_13_blocked_and_minor_requires_guardian_consent(
    auth_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, _ = auth_client

    under_13 = client.post(
        "/api/auth/register",
        json={
            "display_name": "YoungUser",
            "email": "young@example.com",
            "password": "ValidPassword1",
            "date_of_birth": _under_13_dob(),
            "terms_accepted": True,
            "guardian_consent_confirmed": True,
            "guardian_email": "parent@example.com",
        },
    )
    assert under_13.status_code == 422

    minor_missing = client.post(
        "/api/auth/register",
        json={
            "display_name": "TeenUser",
            "email": "teen@example.com",
            "password": "ValidPassword1",
            "date_of_birth": _minor_dob(),
            "terms_accepted": True,
            "guardian_consent_confirmed": False,
        },
    )
    assert minor_missing.status_code == 422

    minor_same_email = client.post(
        "/api/auth/register",
        json={
            "display_name": "TeenUser",
            "email": "teen@example.com",
            "password": "ValidPassword1",
            "date_of_birth": _minor_dob(),
            "terms_accepted": True,
            "guardian_consent_confirmed": True,
            "guardian_email": "teen@example.com",
        },
    )
    assert minor_same_email.status_code == 422

    minor_ok = client.post(
        "/api/auth/register",
        json={
            "display_name": "TeenUser",
            "email": "teen@example.com",
            "password": "ValidPassword1",
            "date_of_birth": _minor_dob(),
            "terms_accepted": True,
            "guardian_consent_confirmed": True,
            "guardian_email": "guardian@example.com",
        },
    )
    assert minor_ok.status_code == 201
    assert minor_ok.json()["is_minor"] is True


def test_login_invalid_credentials_csrf_and_logout_flow(
    auth_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, _ = auth_client

    reg = client.post(
        "/api/auth/register",
        json={
            "display_name": "Meera",
            "email": "meera@example.com",
            "password": "ValidPassword1",
            "date_of_birth": _adult_dob(),
            "terms_accepted": True,
        },
    )
    assert reg.status_code == 201

    # Logout without CSRF header must be blocked (403)
    bad_out = client.post("/api/auth/logout")
    assert bad_out.status_code == 403

    # Logout with valid CSRF header succeeds
    out = client.post("/api/auth/logout", headers=csrf_headers(client))
    assert out.status_code == 200
    assert client.get("/api/auth/me").status_code == 401

    bad_pw = client.post(
        "/api/auth/login",
        json={"email": "meera@example.com", "password": "WrongPassword1"},
    )
    assert bad_pw.status_code == 401
    assert client.get("/api/auth/me").status_code == 401

    good = client.post(
        "/api/auth/login",
        json={"email": "MEERA@example.com", "password": "ValidPassword1"},
    )
    assert good.status_code == 200
    assert good.json()["display_name"] == "Meera"
    assert client.get("/api/auth/me").status_code == 200


def test_protected_route_blocks_unauthenticated_and_expired_sessions(
    auth_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, session_factory = auth_client

    assert client.get("/api/auth/me").status_code == 401

    reg = client.post(
        "/api/auth/register",
        json={
            "display_name": "Kabir",
            "email": "kabir@example.com",
            "password": "ValidPassword1",
            "date_of_birth": _adult_dob(),
            "terms_accepted": True,
        },
    )
    assert reg.status_code == 201
    assert client.get("/api/auth/me").status_code == 200

    with session_factory() as db:
        session = db.scalar(select(UserSession))
        assert session is not None
        session.expires_at = utc_now() - timedelta(minutes=1)
        db.commit()

    assert client.get("/api/auth/me").status_code == 401


def test_forgot_and_single_use_reset_password_flow(
    auth_client: tuple[TestClient, sessionmaker[Session]],
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    client, session_factory = auth_client

    client.post(
        "/api/auth/register",
        json={
            "display_name": "Riya",
            "email": "riya@example.com",
            "password": "OldPassword1",
            "date_of_birth": _adult_dob(),
            "terms_accepted": True,
        },
    )

    forgot = client.post("/api/auth/forgot-password", json={"email": "riya@example.com"})
    assert forgot.status_code == 200
    assert forgot.json()["email_delivery_configured"] is False

    with session_factory() as db:
        stored = db.scalar(select(PasswordResetToken))
        assert stored is not None
        assert stored.used_at is None

    raw_token = generate_opaque_token(32)
    with session_factory() as db:
        user = db.scalar(select(User).where(User.email == "riya@example.com"))
        assert user is not None
        db.add(
            PasswordResetToken(
                user_id=user.id,
                token_hash=hash_token(raw_token),
                expires_at=utc_now() + timedelta(minutes=15),
            )
        )
        db.commit()

    reset = client.post(
        "/api/auth/reset-password",
        json={"token": raw_token, "new_password": "NewPassword2"},
    )
    assert reset.status_code == 200
    assert client.get("/api/auth/me").status_code == 401

    reuse = client.post(
        "/api/auth/reset-password",
        json={"token": raw_token, "new_password": "AnotherPassword3"},
    )
    assert reuse.status_code == 400

    assert (
        client.post(
            "/api/auth/login",
            json={"email": "riya@example.com", "password": "OldPassword1"},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/auth/login",
            json={"email": "riya@example.com", "password": "NewPassword2"},
        ).status_code
        == 200
    )

    expired_raw = generate_opaque_token(32)
    with session_factory() as db:
        user = db.scalar(select(User).where(User.email == "riya@example.com"))
        assert user is not None
        db.add(
            PasswordResetToken(
                user_id=user.id,
                token_hash=hash_token(expired_raw),
                expires_at=utc_now() - timedelta(minutes=1),
            )
        )
        db.commit()

    expired_res = client.post(
        "/api/auth/reset-password",
        json={"token": expired_raw, "new_password": "ExpiredTryPassword4"},
    )
    assert expired_res.status_code == 400

    sent_messages: list[object] = []

    class _FakeSMTP:
        def __init__(self, _host: str, _port: int, timeout: int = 10) -> None:
            self.timeout = timeout

        def __enter__(self) -> "_FakeSMTP":
            return self

        def __exit__(self, *_args: object) -> None:
            return None

        def starttls(self) -> None:
            return None

        def login(self, _user: str, _pw: str) -> None:
            return None

        def send_message(self, msg: object) -> None:
            sent_messages.append(msg)

    monkeypatch.setattr("app.services.email.smtplib.SMTP", _FakeSMTP)
    smtp_settings = Settings(
        _env_file=None,
        smtp_host="smtp.example.com",
        smtp_from="noreply@example.com",
        smtp_user="mailer",
        smtp_password="pw",
    )
    from app.services.email import send_password_reset_email

    delivered = send_password_reset_email(
        recipient_email="riya@example.com",
        display_name="Riya",
        raw_token="sample-token",
        settings=smtp_settings,
    )
    assert delivered is True
    assert len(sent_messages) == 1
