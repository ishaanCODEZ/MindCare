"""Emotional Echo analytics computed strictly from stored user check-ins."""

from __future__ import annotations

from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
import re
from typing import Literal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.wellbeing import EmotionCheckIn
from app.schemas.wellbeing import (
    CheckInResponse,
    DailyTrendPoint,
    InsightsResponse,
    MoodDistributionItem,
    ThemeObservation,
)

STOP_WORDS = {
    "about", "after", "again", "also", "because", "been", "before", "being", "between",
    "could", "didn", "doesn", "doing", "down", "during", "even", "feel", "feeling",
    "feels", "felt", "from", "going", "good", "have", "having", "here", "into", "just",
    "keep", "kind", "know", "like", "little", "lots", "made", "make", "many", "maybe",
    "mind", "more", "most", "much", "myself", "need", "only", "other", "over", "really",
    "right", "some", "something", "still", "such", "than", "that", "their", "them",
    "then", "there", "these", "they", "thing", "things", "think", "this", "those",
    "though", "through", "time", "today", "very", "want", "what", "when", "where",
    "which", "while", "with", "without", "would", "your",
}


def _as_utc(dt: datetime) -> datetime:
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def compute_emotional_echo(
    db: Session,
    *,
    user: User,
    range_key: Literal["7d", "30d"],
) -> InsightsResponse:
    """Compute non-diagnostic Emotional Echo analytics for the authenticated user."""
    if not user.privacy_analytics_consent:
        return InsightsResponse(
            range=range_key,
            analytics_consent_enabled=False,
            total_checkins=0,
            range_checkins=0,
            most_common_mood=None,
            average_intensity=None,
            last_checkin_at=None,
            insufficient_data=True,
            summary_note=(
                "Emotional Echo pattern summaries are paused because analytics consent is turned off "
                "in your privacy settings."
            ),
            daily_trend=[],
            mood_distribution=[],
            recurring_themes=[],
            recent_reflections=[],
        )

    all_entries = db.scalars(
        select(EmotionCheckIn)
        .where(EmotionCheckIn.user_id == user.id)
        .order_by(EmotionCheckIn.recorded_at.desc())
    ).all()

    total_checkins = len(all_entries)
    days_window = 7 if range_key == "7d" else 30
    now = datetime.now(timezone.utc)
    cutoff = (now - timedelta(days=days_window - 1)).replace(
        hour=0, minute=0, second=0, microsecond=0
    )

    window_entries = [e for e in all_entries if _as_utc(e.recorded_at) >= cutoff]
    range_checkins = len(window_entries)

    if total_checkins == 0 or range_checkins == 0:
        return InsightsResponse(
            range=range_key,
            analytics_consent_enabled=True,
            total_checkins=total_checkins,
            range_checkins=range_checkins,
            most_common_mood=None,
            average_intensity=None,
            last_checkin_at=all_entries[0].recorded_at if all_entries else None,
            insufficient_data=True,
            summary_note=(
                "No check-ins recorded in this window yet. Save a few moments in Emotion Studio "
                "to see your personal rhythm here."
            ),
            daily_trend=[],
            mood_distribution=[],
            recurring_themes=[],
            recent_reflections=[],
        )

    # Group by calendar day in UTC across the selected window
    by_day: dict[str, list[int]] = defaultdict(list)
    for item in window_entries:
        day_key = _as_utc(item.recorded_at).strftime("%Y-%m-%d")
        by_day[day_key].append(item.intensity)

    daily_trend: list[DailyTrendPoint] = []
    for offset in range(days_window):
        day_dt = cutoff + timedelta(days=offset)
        day_key = day_dt.strftime("%Y-%m-%d")
        vals = by_day.get(day_key, [])
        if vals:
            avg_val = round(sum(vals) / len(vals), 2)
            daily_trend.append(
                DailyTrendPoint(
                    label=day_dt.strftime("%b %d") if days_window == 30 else day_dt.strftime("%a %d"),
                    date=day_key,
                    average_intensity=avg_val,
                    count=len(vals),
                )
            )

    mood_counts = Counter(item.mood_id for item in window_entries)
    most_common_mood = mood_counts.most_common(1)[0][0]
    average_intensity = round(
        sum(item.intensity for item in window_entries) / range_checkins, 2
    )

    mood_distribution = [
        MoodDistributionItem(
            mood_id=mood_id,
            count=count,
            percentage=round((count / range_checkins) * 100, 1),
        )
        for mood_id, count in mood_counts.most_common()
    ]

    # Recurring themes only when sufficient data exists (>= 3 check-ins with notes)
    recurring_themes: list[ThemeObservation] = []
    notes = [item.note for item in window_entries if item.note and item.note.strip()]
    if len(notes) >= 3:
        word_counts: Counter[str] = Counter()
        for note_text in notes:
            words = set(re.findall(r"[a-z]{4,}", note_text.lower()))
            for word in words:
                if word not in STOP_WORDS:
                    word_counts[word] += 1
        for word, mentions in word_counts.most_common(5):
            if mentions >= 2:
                recurring_themes.append(
                    ThemeObservation(
                        theme=word,
                        mentions=mentions,
                        disclaimer="Observed word frequency across your check-in notes — not a clinical cause or diagnosis.",
                    )
                )

    recent_reflections = [
        CheckInResponse.model_validate(item)
        for item in window_entries
        if item.note and item.note.strip()
    ][:5]

    insufficient_data = range_checkins < 3
    summary_note = (
        f"Based on {range_checkins} check-in(s) in the last {days_window} days. "
        "Add a few more moments before looking for broader patterns."
        if insufficient_data
        else (
            f"Summary across {range_checkins} recorded moments in the last {days_window} days. "
            "Patterns reflect what you logged — never clinical diagnoses or proven causes."
        )
    )

    return InsightsResponse(
        range=range_key,
        analytics_consent_enabled=True,
        total_checkins=total_checkins,
        range_checkins=range_checkins,
        most_common_mood=most_common_mood,
        average_intensity=average_intensity,
        last_checkin_at=all_entries[0].recorded_at,
        insufficient_data=insufficient_data,
        summary_note=summary_note,
        daily_trend=daily_trend,
        mood_distribution=mood_distribution,
        recurring_themes=recurring_themes,
        recent_reflections=recent_reflections,
    )
