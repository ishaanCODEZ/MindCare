"""Human Support verified resources and guidance endpoint."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.wellbeing import SupportResourceItem, SupportResourcesResponse

router = APIRouter(prefix="/support", tags=["Human Support"])


@router.get(
    "/resources",
    response_model=SupportResourcesResponse,
    summary="Get honest human support pathways and emergency guidance",
)
def get_support_resources(
    _current_user: User = Depends(get_current_user),
) -> SupportResourcesResponse:
    """Return verified support guidance without fabricated counsellor directories or availability."""
    return SupportResourcesResponse(
        ai_vs_human_notice=(
            "MindCare tools and the AI Companion are self-reflection aids, not clinicians. "
            "If you are navigating persistent distress, trauma, or safety concerns, connecting "
            "with a qualified human professional or trusted person is essential."
        ),
        emergency_guidance=(
            "If you or someone near you may be in immediate danger, call 112 (India emergency "
            "services) or your local emergency number, or visit the nearest hospital emergency department."
        ),
        resources=[
            SupportResourceItem(
                id="india-112",
                category="emergency",
                title="Immediate Emergency Response (India)",
                description=(
                    "24/7 national emergency response number for urgent medical, safety, or crisis assistance."
                ),
                contact_label="Call 112",
                phone_or_action="tel:112",
                verified_scope="National emergency helpline (India)",
            ),
            SupportResourceItem(
                id="campus-counselling",
                category="institutional",
                title="Your University Counselling & Student Wellness Office",
                description=(
                    "MindCare does not display fake bookings or unverified counsellor availability. "
                    "Check your university student portal or student affairs office for official confidential appointments."
                ),
                contact_label="Request campus referral workflow",
                phone_or_action=None,
                verified_scope="Institutional guidance (verify on your campus directory)",
            ),
            SupportResourceItem(
                id="trusted-person",
                category="trusted_circle",
                title="Reach Out to Someone You Trust",
                description=(
                    "Talking to a friend, family member, mentor, or resident advisor is often the safest first bridge to care."
                ),
                contact_label="Prepare a conversation starter",
                phone_or_action=None,
                verified_scope="Personal support network",
            ),
            SupportResourceItem(
                id="clinical-referral",
                category="clinical_guidance",
                title="Licensed Mental Health Professionals",
                description=(
                    "For ongoing anxiety, low mood, or clinical assessment, seek a licensed psychologist, "
                    "counsellor, or psychiatrist through your university health service or family physician."
                ),
                contact_label="Prepare referral questions",
                phone_or_action=None,
                verified_scope="Professional care pathway",
            ),
        ],
    )
