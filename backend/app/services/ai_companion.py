"""Server-side AI Companion provider integration, local reflection mode, and crisis safety."""

from __future__ import annotations

import logging
import re

from fastapi import HTTPException, status
import httpx

from app.core.config import Settings

logger = logging.getLogger(__name__)

COMPANION_SYSTEM_PROMPT = (
    "You are MindCare Companion, a warm, calm, non-judgemental emotional reflection space for students. "
    "You are NOT a doctor, psychologist, psychiatrist, licensed therapist, crisis service, or diagnostic tool. "
    "Rules you must strictly follow:\n"
    "1. Never claim to be a clinician, therapist, or medical professional.\n"
    "2. Never diagnose mental health conditions or prescribe/advise stopping prescribed medication or therapy.\n"
    "3. Keep responses empathetic, grounded, concise (2-4 short paragraphs max), and reflective.\n"
    "4. Encourage reaching out to trusted people, university counselling, or qualified professionals when distress is sustained.\n"
    "5. Do not invent facts about the user or pretend to perform clinical assessments."
)

CRISIS_PATTERNS = re.compile(
    r"\b("
    r"kill\s+myself|end\s+my\s+life|want\s+to\s+die|wish\s+i\s+was\s+dead|wish\s+i\s+were\s+dead|"
    r"suicid(e|al)|self[-\s]?harm|hurt\s+myself|cutting\s+myself|take\s+my\s+own\s+life|"
    r"no\s+reason\s+to\s+live|overdos(e|ing)"
    r")\b",
    re.IGNORECASE,
)

CRISIS_ESCALATION_MESSAGE = (
    "I'm really glad you spoke up, and I want you to be safe right now. "
    "Because MindCare is a reflection companion and not a crisis service or clinician, "
    "please connect with real human support immediately:\n\n"
    "• **Emergency assistance:** Call **112** (India) or your local emergency number, or go to the nearest hospital emergency department.\n"
    "• **Right now:** Stay with a trusted friend, family member, roommate, or campus warden if you can.\n"
    "• **Student support:** Reach out to your university's student counselling or crisis support team for immediate human care."
)


def detect_crisis_intent(text: str) -> bool:
    """Detect explicit self-harm or crisis language requiring immediate human escalation."""
    return bool(CRISIS_PATTERNS.search(text))


def _generate_local_reflection_reply(text: str, history: list[dict[str, str]]) -> str:
    """Generate transparent rule-based supportive prompts when no AI API key is active."""
    message = text.lower().strip()
    is_followup = sum(1 for item in history if item["role"] == "user") > 1

    if any(word in message for word in ["deadline", "exam", "study", "assignment", "pressure", "grade", "fail"]):
        return (
            "It sounds like you have a lot of academic weight on your shoulders right now. "
            "When deadlines pile up, everything can feel equally urgent at the exact same moment.\n\n"
            "Would it help to pick just one small step for the next 15 minutes and give yourself permission "
            "to set the rest down until that step is done?"
        )

    if any(word in message for word in ["lonely", "alone", "disconnected", "friend", "nobody", "miss"]):
        return (
            "Feeling disconnected can hurt deeply, especially when it seems like everyone else has their circle.\n\n"
            "You don't have to minimize that feeling. Is there one person—a friend, classmate, or family member—"
            "you might feel comfortable sending even a brief message to today?"
        )

    if any(word in message for word in ["anxious", "anxiety", "overthinking", "stress", "worried", "panic", "overwhelmed"]):
        return (
            "It sounds like your mind is working overtime trying to anticipate every possible outcome. "
            "That kind of constant alertness is exhausting.\n\n"
            "Before trying to solve anything, consider taking one slow exhale and noticing one physical "
            "detail in the room around you. What single thought feels heaviest right now?"
        )

    if any(word in message for word in ["sleep", "tired", "exhausted", "burnout", "drained"]):
        return (
            "Carrying fatigue on top of emotional strain makes even small tasks feel steep.\n\n"
            "If you can, give yourself permission to scale tonight down to bare essentials and rest. "
            "What would make the next hour feel just a little gentler?"
        )

    if any(word in message for word in ["sad", "upset", "cry", "hurt", "bad day", "low"]):
        return (
            "I'm sorry things feel heavy right now. You don't have to force a silver lining or pretend "
            "everything is fine here.\n\n"
            "Would you like to write a little more about what brought this up, or pause in the Recovery Room for a breath?"
        )

    if any(word in message for word in ["happy", "excited", "proud", "good", "great", "calm", "better"]):
        return (
            "It's good to hear a steadier or brighter moment is here—positive shifts deserve space too.\n\n"
            "What helped make space for this feeling today?"
        )

    if is_followup:
        return (
            "Thank you for continuing to put words to what you're carrying. "
            "In local reflection mode, I can't reason like a live AI model or offer clinical advice, "
            "but noticing what matters most to you is still valuable.\n\n"
            "If you had to summarize what you most need right now—rest, clarity, or someone to listen—which feels closest?"
        )

    return (
        "Thank you for sharing that here. You don't need to organize your thoughts perfectly or rush into solutions.\n\n"
        "Let's take it one thought at a time: what part of what you're carrying feels most important to name right now?"
    )


def generate_companion_reply(
    *,
    history: list[dict[str, str]],
    settings: Settings,
) -> tuple[str, bool, str]:
    """
    Generate a supportive companion reply.

    1. Crisis safety language always triggers immediate human-support escalation.
    2. When no server-side AI_API_KEY is configured, transparently uses Local reflection mode.
    3. When AI_API_KEY is configured, calls the configured provider and falls back gracefully
       to Local reflection mode if the external provider rejects or fails.
    """
    latest_user_text = ""
    for msg in reversed(history):
        if msg["role"] == "user":
            latest_user_text = msg["content"]
            break

    if detect_crisis_intent(latest_user_text):
        return CRISIS_ESCALATION_MESSAGE, True, "safety_escalation"

    if not settings.ai_configured:
        reply = _generate_local_reflection_reply(latest_user_text, history)
        return reply, False, "local_reflection_mode"

    recent_history = history[-12:]

    try:
        if settings.ai_provider == "gemini":
            reply = _call_gemini(recent_history, settings)
        else:
            reply = _call_openai_compatible(recent_history, settings)
    except HTTPException:
        logger.warning("External AI provider unavailable; falling back to local reflection mode.")
        return _generate_local_reflection_reply(latest_user_text, history), False, "local_reflection_fallback"
    except (httpx.HTTPError, KeyError, ValueError) as exc:
        logger.warning("AI provider call failed (%s); using local reflection fallback.", type(exc).__name__)
        return _generate_local_reflection_reply(latest_user_text, history), False, "local_reflection_fallback"

    if detect_crisis_intent(reply):
        return CRISIS_ESCALATION_MESSAGE, True, "safety_escalation"

    return reply, False, f"{settings.ai_provider}:{settings.ai_model}"


def _call_openai_compatible(history: list[dict[str, str]], settings: Settings) -> str:
    base_url = (settings.ai_base_url or "https://api.openai.com/v1").rstrip("/")
    url = f"{base_url}/chat/completions"
    messages = [{"role": "system", "content": COMPANION_SYSTEM_PROMPT}, *history]
    headers = {
        "Authorization": f"Bearer {settings.ai_api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": settings.ai_model,
        "messages": messages,
        "temperature": 0.65,
        "max_tokens": 420,
    }
    with httpx.Client(timeout=25.0) as client:
        res = client.post(url, headers=headers, json=payload)
    if res.status_code >= 400:
        logger.warning("AI provider returned HTTP %s.", res.status_code)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI provider rejected the request.",
        )
    data = res.json()
    content = data["choices"][0]["message"]["content"]
    if not isinstance(content, str) or not content.strip():
        raise ValueError("Empty assistant reply")
    return content.strip()


def _call_gemini(history: list[dict[str, str]], settings: Settings) -> str:
    model = settings.ai_model or "gemini-2.5-flash"
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    contents = [
        {
            "role": "model" if item["role"] == "assistant" else "user",
            "parts": [{"text": item["content"]}],
        }
        for item in history
    ]
    payload = {
        "systemInstruction": {"parts": [{"text": COMPANION_SYSTEM_PROMPT}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.65, "maxOutputTokens": 420},
    }
    headers = {
        "x-goog-api-key": settings.ai_api_key or "",
        "Content-Type": "application/json",
    }
    with httpx.Client(timeout=25.0) as client:
        res = client.post(url, headers=headers, json=payload)
    if res.status_code >= 400:
        logger.warning("Gemini provider returned HTTP %s.", res.status_code)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Gemini provider rejected the request.",
        )
    data = res.json()
    text = data["candidates"][0]["content"]["parts"][0]["text"]
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Empty Gemini reply")
    return text.strip()
