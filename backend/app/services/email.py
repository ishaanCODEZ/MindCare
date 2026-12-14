"""Configurable outbound email service for password recovery."""

from __future__ import annotations

from email.message import EmailMessage
import logging
import smtplib
from urllib.parse import quote

from app.core.config import Settings

logger = logging.getLogger(__name__)


def send_password_reset_email(
    *,
    recipient_email: str,
    display_name: str,
    raw_token: str,
    settings: Settings,
) -> bool:
    """
    Send a password recovery link via SMTP when configured.

    Returns True if an email was dispatched through SMTP, or False if SMTP
    delivery is not configured in the current environment.
    """
    reset_url = f"{settings.frontend_url}/forgot-password?token={quote(raw_token, safe='')}"

    if not settings.smtp_configured:
        logger.info(
            "Password reset token generated for %s, but SMTP is not configured; no email was sent.",
            recipient_email,
        )
        return False

    msg = EmailMessage()
    msg["Subject"] = "MindCare — Reset your password"
    msg["From"] = settings.smtp_from or ""
    msg["To"] = recipient_email
    msg.set_content(
        f"Hi {display_name},\n\n"
        "We received a request to reset your MindCare password.\n"
        f"Use this single-use link within {settings.reset_token_ttl_minutes} minutes:\n\n"
        f"{reset_url}\n\n"
        "If you did not request this change, you can safely ignore this email.\n"
    )

    try:
        with smtplib.SMTP(settings.smtp_host or "", settings.smtp_port, timeout=10) as client:
            if settings.smtp_use_tls:
                client.starttls()
            if settings.smtp_user and settings.smtp_password:
                client.login(settings.smtp_user, settings.smtp_password)
            client.send_message(msg)
        return True
    except OSError as exc:
        logger.error("Failed to send password reset email via SMTP (%s).", type(exc).__name__)
        return False
