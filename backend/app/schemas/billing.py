"""计费相关 schema。"""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, HttpUrl


class CheckoutSessionRequest(BaseModel):
    product: Literal["subscription_pro", "credit_pack_small"]
    success_url: HttpUrl
    cancel_url: HttpUrl


class CheckoutSessionResponse(BaseModel):
    session_id: str
    checkout_url: str


class PortalSessionRequest(BaseModel):
    return_url: HttpUrl


class PortalSessionResponse(BaseModel):
    portal_url: str


class SubscriptionSnapshotResponse(BaseModel):
    plan_code: str
    status: str
    current_period_end: datetime | None
    cancel_at_period_end: bool


class BillingWebhookResponse(BaseModel):
    received: bool
    event_type: str
    processed: bool
    message: str | None = Field(default=None)
