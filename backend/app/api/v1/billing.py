"""计费 API。"""

from fastapi import APIRouter, Depends, Header, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db_session
from app.models import User
from app.schemas.billing import (
    BillingWebhookResponse,
    CheckoutSessionRequest,
    CheckoutSessionResponse,
    PortalSessionRequest,
    PortalSessionResponse,
    SubscriptionSnapshotResponse,
)
from app.services import BillingService

router = APIRouter(prefix="/api/v1/billing", tags=["billing"])


@router.post("/checkout", response_model=CheckoutSessionResponse)
async def create_checkout(
    payload: CheckoutSessionRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> CheckoutSessionResponse:
    service = BillingService(session)
    return await service.create_checkout_session(user=user, payload=payload)


@router.post("/portal", response_model=PortalSessionResponse)
async def create_portal(
    payload: PortalSessionRequest,
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> PortalSessionResponse:
    service = BillingService(session)
    return await service.create_portal_session(user=user, payload=payload)


@router.get("/subscription", response_model=SubscriptionSnapshotResponse)
async def get_subscription_snapshot(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> SubscriptionSnapshotResponse:
    service = BillingService(session)
    return await service.get_subscription_snapshot(user=user)


@router.post("/webhook/stripe", response_model=BillingWebhookResponse)
async def handle_stripe_webhook(
    request: Request,
    stripe_signature: str | None = Header(default=None, alias="Stripe-Signature"),
    session: AsyncSession = Depends(get_db_session),
) -> BillingWebhookResponse:
    service = BillingService(session)
    raw_body = await request.body()
    return await service.handle_stripe_webhook(raw_body=raw_body, stripe_signature=stripe_signature)

