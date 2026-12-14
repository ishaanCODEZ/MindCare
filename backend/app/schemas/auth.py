"""Pydantic schemas for authentication, registration, onboarding, profile, and recovery."""

from __future__ import annotations

from datetime import date, datetime
import re
import uuid

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

VALID_THEMES = {"ember", "lavender", "midnight", "rose", "soft", "system"}


def calculate_age(dob: date, today: date | None = None) -> int:
    """Calculate completed age in years from a date of birth."""
    ref = today or date.today()
    return ref.year - dob.year - ((ref.month, ref.day) < (dob.month, dob.day))


def validate_password_strength(password: str) -> str:
    """Ensure passwords meet minimum length and character diversity requirements."""
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    if len(password) > 128:
        raise ValueError("Password must be at most 128 characters long.")
    if not re.search(r"[A-Za-z]", password) or not re.search(r"\d", password):
        raise ValueError("Password must include at least one letter and one number.")
    return password


class RegisterRequest(BaseModel):
    """Account registration payload with under-18 consent and safeguarding validation."""

    display_name: str = Field(min_length=1, max_length=64)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    date_of_birth: date
    terms_accepted: bool
    guardian_consent_confirmed: bool = False
    guardian_email: EmailStr | None = None

    @field_validator("display_name")
    @classmethod
    def clean_display_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Display name must not be empty.")
        return cleaned

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("guardian_email")
    @classmethod
    def normalize_guardian_email(cls, value: EmailStr | None) -> str | None:
        if value is None:
            return None
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def check_password_strength(cls, value: str) -> str:
        return validate_password_strength(value)

    @model_validator(mode="after")
    def check_age_safeguarding_and_consent(self) -> "RegisterRequest":
        today = date.today()
        if self.date_of_birth > today:
            raise ValueError("Date of birth cannot be in the future.")
        age = calculate_age(self.date_of_birth, today)
        if age > 120:
            raise ValueError("Please enter a valid date of birth.")
        if age < 13:
            raise ValueError(
                "MindCare accounts require users to be at least 13 years old. "
                "If you need immediate support, please speak with a trusted adult or local support line."
            )
        if not self.terms_accepted:
            raise ValueError("Please acknowledge MindCare's non-clinical boundary and privacy notice.")
        if age < 18:
            if not self.guardian_consent_confirmed:
                raise ValueError(
                    "Parent or legal guardian consent is required to register if you are under 18."
                )
            if not self.guardian_email:
                raise ValueError(
                    "A parent or legal guardian email address is required for users under 18."
                )
            if str(self.guardian_email).lower() == str(self.email).lower():
                raise ValueError(
                    "Guardian email must be different from your own account email."
                )
        return self


class LoginRequest(BaseModel):
    """Email and password login payload."""

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class ForgotPasswordRequest(BaseModel):
    """Password recovery initiation payload."""

    email: EmailStr

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class ResetPasswordRequest(BaseModel):
    """Password reset completion payload using an expiring single-use token."""

    token: str = Field(min_length=16, max_length=256)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("token")
    @classmethod
    def clean_token(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Reset token is required.")
        return cleaned

    @field_validator("new_password")
    @classmethod
    def check_new_password_strength(cls, value: str) -> str:
        return validate_password_strength(value)


class UserPublic(BaseModel):
    """Safe user profile serialized to authenticated clients (never includes secrets)."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: EmailStr
    display_name: str
    is_minor: bool
    theme_preference: str
    onboarding_completed: bool
    wellbeing_goals: list[str]
    preferred_check_in_focus: str | None
    ai_boundary_acknowledged: bool
    privacy_analytics_consent: bool
    counsellor_share_consent: bool
    created_at: datetime


class ProfileUpdateRequest(BaseModel):
    """Editable user profile, theme, and privacy consent preferences."""

    display_name: str | None = Field(default=None, min_length=1, max_length=64)
    theme_preference: str | None = None
    wellbeing_goals: list[str] | None = Field(default=None, max_length=8)
    preferred_check_in_focus: str | None = Field(default=None, max_length=64)
    privacy_analytics_consent: bool | None = None
    counsellor_share_consent: bool | None = None

    @field_validator("display_name")
    @classmethod
    def clean_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Display name must not be empty.")
        return cleaned

    @field_validator("theme_preference")
    @classmethod
    def validate_theme(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip().lower()
        if cleaned not in VALID_THEMES:
            raise ValueError("Unsupported theme preference.")
        return cleaned

    @field_validator("wellbeing_goals")
    @classmethod
    def clean_goals(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        return [item.strip()[:64] for item in value if item and item.strip()]


class OnboardingRequest(BaseModel):
    """Post-registration onboarding payload allowing optional questions to be skipped."""

    display_name: str | None = Field(default=None, min_length=1, max_length=64)
    wellbeing_goals: list[str] = Field(default_factory=list, max_length=8)
    preferred_check_in_focus: str | None = Field(default=None, max_length=64)
    ai_boundary_acknowledged: bool = True
    privacy_analytics_consent: bool = True
    skipped_optional: bool = False

    @field_validator("display_name")
    @classmethod
    def clean_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Display name must not be empty.")
        return cleaned

    @field_validator("wellbeing_goals")
    @classmethod
    def clean_goals(cls, value: list[str]) -> list[str]:
        return [item.strip()[:64] for item in value if item and item.strip()]


class ChangePasswordRequest(BaseModel):
    """Authenticated password update requiring current password verification."""

    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def check_new_password(cls, value: str) -> str:
        return validate_password_strength(value)


class DeleteAccountRequest(BaseModel):
    """Explicit confirmation required before permanent account deletion."""

    password: str = Field(min_length=1, max_length=128)
    confirm_phrase: str = Field(min_length=1, max_length=32)

    @field_validator("confirm_phrase")
    @classmethod
    def check_phrase(cls, value: str) -> str:
        if value.strip().upper() != "DELETE":
            raise ValueError("Type DELETE to permanently delete your account.")
        return "DELETE"


class AuthMessageResponse(BaseModel):
    """Status message returned by logout, password recovery, and account mutation endpoints."""

    message: str
    email_delivery_configured: bool | None = None
