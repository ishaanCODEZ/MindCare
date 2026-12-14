"""End-to-end tests for Profile, Onboarding, Check-ins, Journal, Insights, Companion, Recovery, Support, and Inner Space."""

from __future__ import annotations

from collections.abc import Generator
from datetime import date

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import Settings, get_settings
from app.core.database import Base, get_db
from app.main import create_app


def _adult_dob() -> str:
    today = date.today()
    return date(today.year - 21, today.month, min(today.day, 28)).isoformat()


def _make_client_factory(settings: Settings):
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    session_factory = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)

    app = create_app(settings)

    def _override_db() -> Generator[Session, None, None]:
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_db
    app.dependency_overrides[get_settings] = lambda: settings
    return app


def _register_and_headers(client: TestClient, email: str, name: str) -> dict[str, str]:
    res = client.post(
        "/api/auth/register",
        json={
            "display_name": name,
            "email": email,
            "password": "StrongPassword1",
            "date_of_birth": _adult_dob(),
            "terms_accepted": True,
        },
    )
    assert res.status_code == 201
    return {"X-CSRF-Token": client.cookies.get("mindcare_csrf") or ""}


def test_unauthorized_access_blocked_across_all_protected_endpoints() -> None:
    app = _make_client_factory(Settings(_env_file=None))
    with TestClient(app) as client:
        for method, path in [
            ("GET", "/api/users/me"),
            ("GET", "/api/checkins"),
            ("GET", "/api/journal"),
            ("GET", "/api/insights"),
            ("GET", "/api/companion/conversations"),
            ("GET", "/api/recovery/sessions"),
            ("GET", "/api/support/resources"),
            ("GET", "/api/inner-space"),
        ]:
            res = client.request(method, path)
            assert res.status_code == 401


def test_onboarding_profile_password_change_export_and_delete() -> None:
    app = _make_client_factory(Settings(_env_file=None))
    with TestClient(app) as client:
        headers = _register_and_headers(client, "user1@example.com", "Aarav")

        onb = client.post(
            "/api/users/me/onboarding",
            headers=headers,
            json={
                "display_name": "Aarav K",
                "wellbeing_goals": ["Academic calm", "Better sleep"],
                "preferred_check_in_focus": "Evening pause",
                "ai_boundary_acknowledged": True,
                "privacy_analytics_consent": True,
                "skipped_optional": False,
            },
        )
        assert onb.status_code == 200
        assert onb.json()["onboarding_completed"] is True
        assert onb.json()["display_name"] == "Aarav K"

        patch = client.patch(
            "/api/users/me",
            headers=headers,
            json={"theme_preference": "lavender", "counsellor_share_consent": False},
        )
        assert patch.status_code == 200
        assert patch.json()["theme_preference"] == "lavender"

        # Change password
        pw_res = client.post(
            "/api/users/me/change-password",
            headers=headers,
            json={"current_password": "StrongPassword1", "new_password": "NewPassword99"},
        )
        assert pw_res.status_code == 200

        export_res = client.get("/api/users/me/export")
        assert export_res.status_code == 200
        assert export_res.json()["account"]["email"] == "user1@example.com"

        # Account deletion rejects wrong password
        bad_del = client.request(
            "DELETE",
            "/api/users/me",
            headers=headers,
            json={"password": "WrongPassword1", "confirm_phrase": "DELETE"},
        )
        assert bad_del.status_code == 401

        good_del = client.request(
            "DELETE",
            "/api/users/me",
            headers=headers,
            json={"password": "NewPassword99", "confirm_phrase": "DELETE"},
        )
        assert good_del.status_code == 200
        assert client.get("/api/users/me").status_code == 401


def test_checkins_journal_insights_and_cross_user_isolation() -> None:
    app = _make_client_factory(Settings(_env_file=None))
    with TestClient(app) as client_a, TestClient(app) as client_b:
        headers_a = _register_and_headers(client_a, "alice@example.com", "Alice")
        headers_b = _register_and_headers(client_b, "bob@example.com", "Bob")

        # Empty insights for new user
        empty_ins = client_a.get("/api/insights?range=7d")
        assert empty_ins.status_code == 200
        assert empty_ins.json()["insufficient_data"] is True
        assert empty_ins.json()["total_checkins"] == 0

        # Alice creates 3 check-ins with notes
        c_ids: list[str] = []
        for mood, intensity, note in [
            ("anxious", 4, "Exam deadlines and sleep pressure"),
            ("overwhelmed", 5, "Exam study deadlines feel heavy"),
            ("calm", 2, "Evening walk calmed my deadlines worry"),
        ]:
            c_res = client_a.post(
                "/api/checkins",
                headers=headers_a,
                json={"mood_id": mood, "intensity": intensity, "note": note},
            )
            assert c_res.status_code == 201
            c_ids.append(c_res.json()["id"])

        # Alice edits first check-in
        upd = client_a.patch(
            f"/api/checkins/{c_ids[0]}",
            headers=headers_a,
            json={"intensity": 3},
        )
        assert upd.status_code == 200
        assert upd.json()["intensity"] == 3

        # Bob cannot view, edit, or delete Alice's check-in (cross-user isolation)
        assert client_b.get("/api/checkins").json() == []
        assert (
            client_b.patch(
                f"/api/checkins/{c_ids[0]}", headers=headers_b, json={"intensity": 1}
            ).status_code
            == 404
        )
        assert client_b.delete(f"/api/checkins/{c_ids[0]}", headers=headers_b).status_code == 404

        # Insights computed strictly from Alice's real check-ins
        ins = client_a.get("/api/insights?range=7d")
        assert ins.status_code == 200
        body = ins.json()
        assert body["total_checkins"] == 3
        assert body["insufficient_data"] is False
        assert any(item["theme"] == "deadlines" for item in body["recurring_themes"])

        # Alice creates, searches, edits, exports, and deletes a private journal entry
        j_res = client_a.post(
            "/api/journal",
            headers=headers_a,
            json={"title": "Late night", "content": "Grateful for quiet music.", "mood_tag": "calm"},
        )
        assert j_res.status_code == 201
        j_id = j_res.json()["id"]

        assert len(client_a.get("/api/journal?q=music").json()) == 1
        assert len(client_a.get("/api/journal?q=unrelated").json()) == 0
        assert client_b.get("/api/journal").json() == []
        assert client_b.delete(f"/api/journal/{j_id}", headers=headers_b).status_code == 404

        j_edit = client_a.patch(
            f"/api/journal/{j_id}",
            headers=headers_a,
            json={"content": "Updated quiet music reflection."},
        )
        assert j_edit.status_code == 200
        assert "Updated" in j_edit.json()["content"]
        assert len(client_a.get("/api/journal/export").json()["entries"]) == 1

        assert client_a.delete(f"/api/journal/{j_id}", headers=headers_a).status_code == 204
        assert client_a.delete(f"/api/checkins/{c_ids[2]}", headers=headers_a).status_code == 204


def test_ai_companion_unconfigured_crisis_safety_and_mocked_provider(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # 1. Without AI_API_KEY configured, status reports Local reflection mode and persists local replies
    app_no_key = _make_client_factory(Settings(_env_file=None, ai_api_key=None))
    with TestClient(app_no_key) as client:
        headers = _register_and_headers(client, "aiuser@example.com", "Neha")
        status_res = client.get("/api/companion/status")
        assert status_res.status_code == 200
        assert status_res.json()["configured"] is False
        assert status_res.json()["mode"] == "local_reflection"
        assert status_res.json()["status_label"] == "Local reflection mode"

        conv = client.post("/api/companion/conversations", headers=headers, json={}).json()
        local_reply = client.post(
            f"/api/companion/conversations/{conv['id']}/messages",
            headers=headers,
            json={"content": "I feel stressed about midterms and deadlines."},
        )
        assert local_reply.status_code == 201
        assert local_reply.json()["assistant_message"]["provider"] == "local_reflection_mode"
        assert local_reply.json()["assistant_message"]["safety_flagged"] is False

        # Crisis message still triggers verified safety escalation immediately
        crisis = client.post(
            f"/api/companion/conversations/{conv['id']}/messages",
            headers=headers,
            json={"content": "I feel like I want to kill myself"},
        )
        assert crisis.status_code == 201
        assert crisis.json()["assistant_message"]["safety_flagged"] is True
        assert "112" in crisis.json()["assistant_message"]["content"]

    # 2. With AI_API_KEY configured, mocked HTTP provider persists multi-turn history & rate limits
    class _FakeHttpResponse:
        status_code = 200

        def json(self):
            return {
                "choices": [
                    {
                        "message": {
                            "content": "It makes sense that midterms feel heavy right now. What feels most urgent today?"
                        }
                    }
                ]
            }

    class _FakeHttpxClient:
        def __init__(self, timeout: float = 25.0) -> None:
            self.timeout = timeout

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return None

        def post(self, _url: str, headers=None, json=None):
            return _FakeHttpResponse()

    monkeypatch.setattr("app.services.ai_companion.httpx.Client", _FakeHttpxClient)
    app_with_key = _make_client_factory(
        Settings(_env_file=None, ai_provider="openai", ai_api_key="test-key-123", ai_rate_limit_per_minute=2)
    )
    with TestClient(app_with_key) as client_a, TestClient(app_with_key) as client_b:
        headers_a = _register_and_headers(client_a, "chat1@example.com", "Rohan")
        _register_and_headers(client_b, "chat2@example.com", "Tara")

        assert client_a.get("/api/companion/status").json()["configured"] is True
        conv = client_a.post("/api/companion/conversations", headers=headers_a, json={}).json()

        msg1 = client_a.post(
            f"/api/companion/conversations/{conv['id']}/messages",
            headers=headers_a,
            json={"content": "Midterms are exhausting me."},
        )
        assert msg1.status_code == 201
        assert "midterms" in msg1.json()["assistant_message"]["content"].lower()

        # Cross-user access blocked
        assert client_b.get(f"/api/companion/conversations/{conv['id']}").status_code == 404

        msg2 = client_a.post(
            f"/api/companion/conversations/{conv['id']}/messages",
            headers=headers_a,
            json={"content": "Maybe starting one small outline."},
        )
        assert msg2.status_code == 201

        # 3rd message within minute hits rate limit (429)
        msg3 = client_a.post(
            f"/api/companion/conversations/{conv['id']}/messages",
            headers=headers_a,
            json={"content": "Rate limit check."},
        )
        assert msg3.status_code == 429

        assert client_a.delete(f"/api/companion/conversations/{conv['id']}", headers=headers_a).status_code == 204


def test_recovery_support_and_inner_space_endpoints() -> None:
    app = _make_client_factory(Settings(_env_file=None))
    with TestClient(app) as client:
        headers = _register_and_headers(client, "zen@example.com", "Maya")

        rec_post = client.post(
            "/api/recovery/sessions",
            headers=headers,
            json={"activity_type": "breathing", "technique_name": "4-6 Calm Breath", "duration_seconds": 120},
        )
        assert rec_post.status_code == 201
        rec_list = client.get("/api/recovery/sessions").json()
        assert rec_list["total_sessions"] == 1
        assert rec_list["total_minutes"] == 2

        sup = client.get("/api/support/resources")
        assert sup.status_code == 200
        assert any(r["id"] == "india-112" for r in sup.json()["resources"])

        # Inner Space default state has audio_enabled=False (never autoplay)
        state = client.get("/api/inner-space").json()
        assert state["audio_enabled"] is False
        assert state["last_chapter_id"] == "muladhara"

        upd = client.patch(
            "/api/inner-space",
            headers=headers,
            json={
                "last_chapter_id": "anahata",
                "completed_chapters": ["muladhara", "anahata"],
                "increment_seven_min": True,
                "gratitude_items": [
                    {"id": "g1", "text": "Morning tea with family", "kind": "gratitude", "created_at": "2026-12-14"}
                ],
            },
        )
        assert upd.status_code == 200
        assert upd.json()["seven_min_sessions"] == 1
        assert upd.json()["completed_chapters"] == ["muladhara", "anahata"]

        ref = client.post(
            "/api/inner-space/reflections",
            headers=headers,
            json={
                "chapter_id": "anahata",
                "prompt_question": "Where did kindness feel easiest today?",
                "reflection_text": "Listening patiently to a friend.",
            },
        )
        assert ref.status_code == 201
        ref_id = ref.json()["id"]
        assert len(client.get("/api/inner-space").json()["reflections"]) == 1
        assert client.delete(f"/api/inner-space/reflections/{ref_id}", headers=headers).status_code == 204
