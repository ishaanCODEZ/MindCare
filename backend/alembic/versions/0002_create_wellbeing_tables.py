"""Add user onboarding/privacy fields and wellbeing, companion, and inner space tables.

Revision ID: 0002_create_wellbeing_tables
Revises: 0001_create_auth_tables
Create Date: 2026-12-14 01:36:00.000000
"""

from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_create_wellbeing_tables"
down_revision: Union[str, Sequence[str], None] = "0001_create_auth_tables"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add profile/onboarding columns and core wellbeing tables."""
    op.add_column(
        "users",
        sa.Column(
            "theme_preference",
            sa.String(length=24),
            nullable=False,
            server_default="ember",
        ),
    )
    op.add_column(
        "users",
        sa.Column(
            "onboarding_completed",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )
    op.add_column(
        "users",
        sa.Column("wellbeing_goals", sa.JSON(), nullable=False, server_default="[]"),
    )
    op.add_column(
        "users",
        sa.Column("preferred_check_in_focus", sa.String(length=64), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column(
            "ai_boundary_acknowledged",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )
    op.add_column(
        "users",
        sa.Column(
            "privacy_analytics_consent",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("true"),
        ),
    )
    op.add_column(
        "users",
        sa.Column(
            "counsellor_share_consent",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )

    op.create_table(
        "emotion_checkins",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("mood_id", sa.String(length=32), nullable=False),
        sa.Column("intensity", sa.SmallInteger(), nullable=False),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("recorded_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "intensity >= 1 AND intensity <= 5",
            name=op.f("ck_emotion_checkins_intensity_range"),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_emotion_checkins_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_emotion_checkins")),
    )
    op.create_index(op.f("ix_emotion_checkins_mood_id"), "emotion_checkins", ["mood_id"], unique=False)
    op.create_index(
        op.f("ix_emotion_checkins_recorded_at"), "emotion_checkins", ["recorded_at"], unique=False
    )
    op.create_index(op.f("ix_emotion_checkins_user_id"), "emotion_checkins", ["user_id"], unique=False)

    op.create_table(
        "journal_entries",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=140), nullable=True),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("mood_tag", sa.String(length=32), nullable=True),
        sa.Column("is_private", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_journal_entries_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_journal_entries")),
    )
    op.create_index(op.f("ix_journal_entries_created_at"), "journal_entries", ["created_at"], unique=False)
    op.create_index(op.f("ix_journal_entries_user_id"), "journal_entries", ["user_id"], unique=False)

    op.create_table(
        "recovery_sessions",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("activity_type", sa.String(length=32), nullable=False),
        sa.Column("technique_name", sa.String(length=80), nullable=False),
        sa.Column("duration_seconds", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "duration_seconds >= 0",
            name=op.f("ck_recovery_sessions_duration_non_negative"),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_recovery_sessions_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_recovery_sessions")),
    )
    op.create_index(
        op.f("ix_recovery_sessions_activity_type"), "recovery_sessions", ["activity_type"], unique=False
    )
    op.create_index(
        op.f("ix_recovery_sessions_completed_at"), "recovery_sessions", ["completed_at"], unique=False
    )
    op.create_index(op.f("ix_recovery_sessions_user_id"), "recovery_sessions", ["user_id"], unique=False)

    op.create_table(
        "companion_conversations",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("title", sa.String(length=120), nullable=False, server_default="New conversation"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_companion_conversations_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_companion_conversations")),
    )
    op.create_index(
        op.f("ix_companion_conversations_updated_at"),
        "companion_conversations",
        ["updated_at"],
        unique=False,
    )
    op.create_index(
        op.f("ix_companion_conversations_user_id"), "companion_conversations", ["user_id"], unique=False
    )

    op.create_table(
        "companion_messages",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("conversation_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("role", sa.String(length=16), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("safety_flagged", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("provider", sa.String(length=32), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["conversation_id"],
            ["companion_conversations.id"],
            name=op.f("fk_companion_messages_conversation_id_companion_conversations"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_companion_messages_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_companion_messages")),
    )
    op.create_index(
        op.f("ix_companion_messages_conversation_id"),
        "companion_messages",
        ["conversation_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_companion_messages_created_at"), "companion_messages", ["created_at"], unique=False
    )
    op.create_index(op.f("ix_companion_messages_user_id"), "companion_messages", ["user_id"], unique=False)

    op.create_table(
        "inner_space_states",
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("last_chapter_id", sa.String(length=40), nullable=False, server_default="muladhara"),
        sa.Column("completed_chapters", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("audio_enabled", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("audio_preset", sa.String(length=32), nullable=False, server_default="stillness"),
        sa.Column("seven_min_sessions", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("gratitude_items", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_inner_space_states_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("user_id", name=op.f("pk_inner_space_states")),
    )

    op.create_table(
        "inner_space_reflections",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("chapter_id", sa.String(length=40), nullable=False),
        sa.Column("prompt_question", sa.String(length=240), nullable=False),
        sa.Column("reflection_text", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_inner_space_reflections_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_inner_space_reflections")),
    )
    op.create_index(
        op.f("ix_inner_space_reflections_chapter_id"),
        "inner_space_reflections",
        ["chapter_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_inner_space_reflections_created_at"),
        "inner_space_reflections",
        ["created_at"],
        unique=False,
    )
    op.create_index(
        op.f("ix_inner_space_reflections_user_id"), "inner_space_reflections", ["user_id"], unique=False
    )


def downgrade() -> None:
    """Drop wellbeing, companion, and inner space tables and profile columns."""
    op.drop_index(op.f("ix_inner_space_reflections_user_id"), table_name="inner_space_reflections")
    op.drop_index(op.f("ix_inner_space_reflections_created_at"), table_name="inner_space_reflections")
    op.drop_index(op.f("ix_inner_space_reflections_chapter_id"), table_name="inner_space_reflections")
    op.drop_table("inner_space_reflections")
    op.drop_table("inner_space_states")

    op.drop_index(op.f("ix_companion_messages_user_id"), table_name="companion_messages")
    op.drop_index(op.f("ix_companion_messages_created_at"), table_name="companion_messages")
    op.drop_index(op.f("ix_companion_messages_conversation_id"), table_name="companion_messages")
    op.drop_table("companion_messages")

    op.drop_index(op.f("ix_companion_conversations_user_id"), table_name="companion_conversations")
    op.drop_index(op.f("ix_companion_conversations_updated_at"), table_name="companion_conversations")
    op.drop_table("companion_conversations")

    op.drop_index(op.f("ix_recovery_sessions_user_id"), table_name="recovery_sessions")
    op.drop_index(op.f("ix_recovery_sessions_completed_at"), table_name="recovery_sessions")
    op.drop_index(op.f("ix_recovery_sessions_activity_type"), table_name="recovery_sessions")
    op.drop_table("recovery_sessions")

    op.drop_index(op.f("ix_journal_entries_user_id"), table_name="journal_entries")
    op.drop_index(op.f("ix_journal_entries_created_at"), table_name="journal_entries")
    op.drop_table("journal_entries")

    op.drop_index(op.f("ix_emotion_checkins_user_id"), table_name="emotion_checkins")
    op.drop_index(op.f("ix_emotion_checkins_recorded_at"), table_name="emotion_checkins")
    op.drop_index(op.f("ix_emotion_checkins_mood_id"), table_name="emotion_checkins")
    op.drop_table("emotion_checkins")

    op.drop_column("users", "counsellor_share_consent")
    op.drop_column("users", "privacy_analytics_consent")
    op.drop_column("users", "ai_boundary_acknowledged")
    op.drop_column("users", "preferred_check_in_focus")
    op.drop_column("users", "wellbeing_goals")
    op.drop_column("users", "onboarding_completed")
    op.drop_column("users", "theme_preference")
