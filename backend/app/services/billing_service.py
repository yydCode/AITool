"""计费服务。"""

from __future__ import annotations

import hmac
import json
from datetime import UTC, datetime
from hashlib import sha256
from typing import Any

import httpx
import structlog
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import User
from app.repositories import AuditRepository, BillingRepository, UserRepository
from app.schemas.billing import (
    BillingWebhookResponse,
    CheckoutSessionRequest,
    CheckoutSessionResponse,
    PortalSessionRequest,
    PortalSessionResponse,
    SubscriptionSnapshotResponse,
)

logger = structlog.get_logger()


def _parse_stripe_timestamp(value: object) -> datetime | None:
    if not isinstance(value, int):
        return None
    return datetime.fromtimestamp(value, tz=UTC)


class BillingService:
    """封装 Stripe 计费入口与内部账本落库。"""

    def __init__(self, session: AsyncSession):
        self.session = session
        self.billing_repo = BillingRepository(session)
        self.user_repo = UserRepository(session)
        self.audit_repo = AuditRepository(session)

    async def create_checkout_session(
        self,
        *,
        user: User,
        payload: CheckoutSessionRequest,
    ) -> CheckoutSessionResponse:
        self._ensure_stripe_enabled()

        product_config = self._resolve_product_config(payload.product)
        form_data: dict[str, str] = {
            "mode": product_config["mode"],
            "success_url": str(payload.success_url),
            "cancel_url": str(payload.cancel_url),
            "line_items[0][price]": product_config["price_id"],
            "line_items[0][quantity]": "1",
            "client_reference_id": user.id,
            "metadata[user_id]": user.id,
            "metadata[product]": payload.product,
        }

        # 订阅与点数包都会写入统一 metadata, 便于 webhook 幂等处理。
        for key, value in product_config["metadata"].items():
            form_data[f"metadata[{key}]"] = value

        if product_config["mode"] == "subscription":
            form_data["customer_email"] = user.email
        else:
            form_data["customer_email"] = user.email

        data = await self._stripe_post("/checkout/sessions", form_data)
        session_id = data.get("id")
        checkout_url = data.get("url")
        if not isinstance(session_id, str) or not isinstance(checkout_url, str):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="stripe checkout response is invalid",
            )

        await self.audit_repo.create(
            user_id=user.id,
            action="billing.checkout_created",
            resource_type="stripe.checkout_session",
            resource_id=session_id,
            detail={"product": payload.product},
        )
        await self.session.commit()

        return CheckoutSessionResponse(session_id=session_id, checkout_url=checkout_url)

    async def create_portal_session(
        self,
        *,
        user: User,
        payload: PortalSessionRequest,
    ) -> PortalSessionResponse:
        self._ensure_stripe_enabled()

        customer_id = await self._resolve_or_create_customer_id(user)
        data = await self._stripe_post(
            "/billing_portal/sessions",
            {"customer": customer_id, "return_url": str(payload.return_url)},
        )
        portal_url = data.get("url")
        if not isinstance(portal_url, str):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="stripe portal response is invalid",
            )

        await self.audit_repo.create(
            user_id=user.id,
            action="billing.portal_created",
            resource_type="stripe.portal_session",
            resource_id=None,
            detail={},
        )
        await self.session.commit()
        return PortalSessionResponse(portal_url=portal_url)

    async def get_subscription_snapshot(self, *, user: User) -> SubscriptionSnapshotResponse:
        row = await self.billing_repo.get_subscription_by_user(user.id)
        if row is None:
            return SubscriptionSnapshotResponse(
                plan_code=user.plan,
                status="inactive",
                current_period_end=None,
                cancel_at_period_end=False,
            )
        return SubscriptionSnapshotResponse(
            plan_code=row.plan_code,
            status=row.status,
            current_period_end=row.current_period_end,
            cancel_at_period_end=row.cancel_at_period_end,
        )

    async def handle_stripe_webhook(self, *, raw_body: bytes, stripe_signature: str | None) -> BillingWebhookResponse:
        self._ensure_stripe_enabled()
        self._ensure_webhook_signature_valid(raw_body=raw_body, stripe_signature=stripe_signature)

        event = json.loads(raw_body.decode("utf-8"))
        event_id = event.get("id")
        event_type = event.get("type")
        data_object = ((event.get("data") or {}).get("object")) if isinstance(event, dict) else None
        if (
            not isinstance(event_id, str)
            or not isinstance(event_type, str)
            or not isinstance(data_object, dict)
        ):
            return BillingWebhookResponse(
                received=True,
                event_type="unknown",
                processed=False,
                message="invalid payload shape",
            )

        if event_type == "checkout.session.completed":
            processed = await self._handle_checkout_session_completed(event_id=event_id, data_object=data_object)
            await self.audit_repo.create(
                user_id=None,
                action="billing.webhook_received",
                resource_type="stripe.event",
                resource_id=event_id,
                detail={"event_type": event_type, "processed": processed},
            )
            await self.session.commit()
            return BillingWebhookResponse(received=True, event_type=event_type, processed=processed)

        if event_type in {
            "customer.subscription.created",
            "customer.subscription.updated",
            "customer.subscription.deleted",
        }:
            processed = await self._handle_subscription_event(data_object=data_object)
            await self.audit_repo.create(
                user_id=None,
                action="billing.webhook_received",
                resource_type="stripe.event",
                resource_id=event_id,
                detail={"event_type": event_type, "processed": processed},
            )
            await self.session.commit()
            return BillingWebhookResponse(received=True, event_type=event_type, processed=processed)

        return BillingWebhookResponse(received=True, event_type=event_type, processed=False, message="event ignored")

    async def _handle_checkout_session_completed(self, *, event_id: str, data_object: dict[str, Any]) -> bool:
        mode = data_object.get("mode")
        if mode != "payment":
            return False

        metadata = data_object.get("metadata")
        if not isinstance(metadata, dict):
            return False

        user_id = metadata.get("user_id")
        credit_delta_raw = metadata.get("credit_delta")
        source_ref = data_object.get("id")
        if not isinstance(user_id, str) or not isinstance(credit_delta_raw, str):
            return False

        try:
            credit_delta = int(credit_delta_raw)
        except ValueError:
            return False
        if credit_delta <= 0:
            return False

        idempotency_key = f"stripe:event:{event_id}"
        existing = await self.billing_repo.get_credit_ledger_by_idempotency_key(idempotency_key)
        if existing is not None:
            return False

        user = await self.user_repo.get_by_id(user_id)
        if user is None:
            return False

        balance_after = user.credits + credit_delta
        await self.user_repo.update_credits(user, balance_after)
        await self.billing_repo.create_credit_ledger(
            user_id=user.id,
            delta=credit_delta,
            balance_after=balance_after,
            reason="credit_pack_purchase",
            source_type="stripe_checkout",
            source_ref=source_ref if isinstance(source_ref, str) else None,
            idempotency_key=idempotency_key,
            memo="stripe payment mode checkout completed",
        )
        return True

    async def _handle_subscription_event(self, *, data_object: dict[str, Any]) -> bool:
        metadata = data_object.get("metadata")
        if not isinstance(metadata, dict):
            return False

        user_id = metadata.get("user_id")
        if not isinstance(user_id, str):
            return False

        stripe_subscription_id = data_object.get("id")
        stripe_customer_id = data_object.get("customer")
        status_value = data_object.get("status")
        cancel_at_period_end = data_object.get("cancel_at_period_end")
        if (
            not isinstance(stripe_subscription_id, str)
            or not isinstance(stripe_customer_id, str)
            or not isinstance(status_value, str)
        ):
            return False

        plan_code = "pro"
        current_period_start = _parse_stripe_timestamp(data_object.get("current_period_start"))
        current_period_end = _parse_stripe_timestamp(data_object.get("current_period_end"))

        await self.billing_repo.save_subscription(
            user_id=user_id,
            stripe_customer_id=stripe_customer_id,
            stripe_subscription_id=stripe_subscription_id,
            status=status_value,
            plan_code=plan_code,
            current_period_start=current_period_start,
            current_period_end=current_period_end,
            cancel_at_period_end=bool(cancel_at_period_end),
        )
        await self.billing_repo.create_entitlement_snapshot(
            user_id=user_id,
            plan_code=plan_code,
            monthly_credits=1000,
            max_resolution="4096x4096",
            features={"priority_queue": True, "workspace_history_days": 30},
            expires_at=current_period_end,
        )
        return True

    async def _resolve_or_create_customer_id(self, user: User) -> str:
        subscription = await self.billing_repo.get_subscription_by_user(user.id)
        if subscription is not None:
            return subscription.stripe_customer_id

        data = await self._stripe_post(
            "/customers",
            {"email": user.email, "name": user.name, "metadata[user_id]": user.id},
        )
        customer_id = data.get("id")
        if not isinstance(customer_id, str):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="stripe customer response is invalid",
            )
        return customer_id

    async def _stripe_post(self, endpoint: str, form_data: dict[str, str]) -> dict[str, Any]:
        secret_key = settings.STRIPE_SECRET_KEY
        if not secret_key:
            raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="stripe is not configured")

        url = f"{settings.STRIPE_API_BASE_URL.rstrip('/')}{endpoint}"
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.post(
                url,
                data=form_data,
                headers={"Authorization": f"Bearer {secret_key}"},
            )

        if response.status_code >= 400:
            logger.warning(
                "stripe_request_failed",
                endpoint=endpoint,
                status_code=response.status_code,
                body=response.text,
            )
            raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="stripe request failed")

        data = response.json()
        if not isinstance(data, dict):
            raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="stripe response is invalid")
        return data

    def _ensure_stripe_enabled(self) -> None:
        if not settings.STRIPE_SECRET_KEY:
            raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="stripe is not configured")

    def _ensure_webhook_signature_valid(self, *, raw_body: bytes, stripe_signature: str | None) -> None:
        secret = settings.STRIPE_WEBHOOK_SECRET
        if not secret:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="stripe webhook secret is missing",
            )
        if not stripe_signature:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="missing stripe-signature header")

        timestamp: str | None = None
        signature_v1: str | None = None
        for part in stripe_signature.split(","):
            key, _, value = part.partition("=")
            if key == "t":
                timestamp = value
            elif key == "v1":
                signature_v1 = value
        if not timestamp or not signature_v1:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="invalid stripe-signature header")

        signed_payload = f"{timestamp}.{raw_body.decode('utf-8')}".encode()
        expected = hmac.new(secret.encode("utf-8"), signed_payload, sha256).hexdigest()
        if not hmac.compare_digest(expected, signature_v1):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="invalid stripe signature")

    def _resolve_product_config(self, product: str) -> dict[str, Any]:
        if product == "subscription_pro":
            price_id = settings.STRIPE_PRICE_SUBSCRIPTION_PRO
            if not price_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="subscription price is not configured",
                )
            return {
                "mode": "subscription",
                "price_id": price_id,
                "metadata": {
                    "plan_code": "pro",
                    "credit_delta": "0",
                },
            }

        if product == "credit_pack_small":
            price_id = settings.STRIPE_PRICE_CREDIT_PACK_SMALL
            if not price_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="credit pack price is not configured",
                )
            return {
                "mode": "payment",
                "price_id": price_id,
                "metadata": {
                    "credit_delta": str(settings.STRIPE_CREDIT_PACK_SMALL_DELTA),
                    "plan_code": "free",
                },
            }

        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="unsupported product")
