"""计费接口测试。"""

from __future__ import annotations

import hmac
import json
from hashlib import sha256
from typing import Any, cast

from fastapi.testclient import TestClient
from pytest import MonkeyPatch
from sqlalchemy import select

from app.config import settings
from app.core.database import AsyncSessionLocal
from app.models import CreditLedger
from app.services.providers import ExecutionAsset, ImageExecutionResult


def _register_and_token(client: TestClient, email: str = "billing@example.com") -> str:
    response = client.post(
        "/api/v1/auth/register",
        json={"email": email, "name": "Billing User", "password": "password123"},
    )
    assert response.status_code == 200
    return str(response.json()["access_token"])


def _current_user(client: TestClient, token: str) -> dict[str, Any]:
    response = client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    return cast(dict[str, Any], response.json())


def _parse_sse_events(lines: list[str]) -> list[tuple[str, dict[str, Any]]]:
    events: list[tuple[str, dict[str, Any]]] = []
    current_event: str | None = None
    current_data: dict[str, Any] | None = None

    for line in lines:
        if line.startswith("event: "):
            current_event = line.replace("event: ", "", 1)
            continue
        if line.startswith("data: "):
            current_data = cast(dict[str, Any], json.loads(line.replace("data: ", "", 1)))
            continue
        if line == "" and current_event and current_data is not None:
            events.append((current_event, current_data))
            current_event = None
            current_data = None

    return events


def test_checkout_requires_stripe_config(client: TestClient, monkeypatch: MonkeyPatch) -> None:
    token = _register_and_token(client)
    monkeypatch.setattr(settings, "STRIPE_SECRET_KEY", None)

    response = client.post(
        "/api/v1/billing/checkout",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "product": "subscription_pro",
            "success_url": "https://example.com/success",
            "cancel_url": "https://example.com/cancel",
        },
    )
    assert response.status_code == 503


def test_checkout_success_with_mocked_stripe(client: TestClient, monkeypatch: MonkeyPatch) -> None:
    token = _register_and_token(client, email="billing-checkout@example.com")
    monkeypatch.setattr(settings, "STRIPE_SECRET_KEY", "sk_test_123")
    monkeypatch.setattr(settings, "STRIPE_PRICE_SUBSCRIPTION_PRO", "price_pro_123")

    async def fake_stripe_post(self: object, endpoint: str, form_data: dict[str, str]) -> dict[str, Any]:
        del self, form_data
        assert endpoint == "/checkout/sessions"
        return {"id": "cs_test_123", "url": "https://checkout.stripe.com/c/pay/cs_test_123"}

    monkeypatch.setattr("app.services.billing_service.BillingService._stripe_post", fake_stripe_post)

    response = client.post(
        "/api/v1/billing/checkout",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "product": "subscription_pro",
            "success_url": "https://example.com/success",
            "cancel_url": "https://example.com/cancel",
        },
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["session_id"] == "cs_test_123"


def test_stripe_webhook_credit_pack_is_idempotent(client: TestClient, monkeypatch: MonkeyPatch) -> None:
    token = _register_and_token(client, email="billing-webhook@example.com")
    user_before = _current_user(client, token)

    monkeypatch.setattr(settings, "STRIPE_SECRET_KEY", "sk_test_123")
    monkeypatch.setattr(settings, "STRIPE_WEBHOOK_SECRET", "whsec_123")

    webhook_payload = {
        "id": "evt_1001",
        "type": "checkout.session.completed",
        "data": {
            "object": {
                "id": "cs_test_1001",
                "mode": "payment",
                "metadata": {
                    "user_id": user_before["id"],
                    "credit_delta": "120",
                },
            }
        },
    }
    raw = json.dumps(webhook_payload).encode("utf-8")
    timestamp = "1700000000"
    webhook_secret = settings.STRIPE_WEBHOOK_SECRET
    assert webhook_secret is not None
    digest = hmac.new(
        webhook_secret.encode("utf-8"),
        f"{timestamp}.{raw.decode('utf-8')}".encode(),
        sha256,
    ).hexdigest()
    signature = f"t={timestamp},v1={digest}"

    response = client.post(
        "/api/v1/billing/webhook/stripe",
        headers={"Stripe-Signature": signature, "Content-Type": "application/json"},
        content=raw,
    )
    assert response.status_code == 200
    assert response.json()["processed"] is True

    user_after = _current_user(client, token)
    assert user_after["credits"] == user_before["credits"] + 120

    second_response = client.post(
        "/api/v1/billing/webhook/stripe",
        headers={"Stripe-Signature": signature, "Content-Type": "application/json"},
        content=raw,
    )
    assert second_response.status_code == 200
    assert second_response.json()["processed"] is False


def test_subscription_snapshot_defaults_to_inactive(client: TestClient, monkeypatch: MonkeyPatch) -> None:
    token = _register_and_token(client, email="billing-subscription@example.com")
    monkeypatch.setattr(settings, "STRIPE_SECRET_KEY", "sk_test_123")

    response = client.get("/api/v1/billing/subscription", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "inactive"
    assert payload["plan_code"] == "free"


def test_execution_credit_deduction_writes_credit_ledger(client: TestClient, monkeypatch: MonkeyPatch) -> None:
    token = _register_and_token(client, email="billing-ledger-execution@example.com")

    async def fake_execute(
        self: object,
        *,
        request: object,
        provider_model: str,
        routing_mode: str,
    ) -> ImageExecutionResult:
        del self, request
        return ImageExecutionResult(
            output_assets=[ExecutionAsset(url="https://cdn.example.com/ledger-output.png", role="output")],
            provider="fal",
            provider_model=provider_model,
            routing_mode=cast(Any, routing_mode),
            cost=0.02,
            image_count=1,
            resolution="1024x1024",
        )

    monkeypatch.setattr("app.services.providers.fal_image_provider.FalImageProvider.execute", fake_execute)

    with client.stream(
        "POST",
        "/api/v1/tools/background-remover/execute",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "input": {
                "input_asset": {
                    "url": "https://example.com/input.png",
                    "mime_type": "image/png",
                    "filename": "input.png",
                }
            }
        },
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_events(list(response.iter_lines()))

    event_names = [event_name for event_name, _ in events]
    assert event_names == ["start", "done"]
    request_id = str(events[0][1]["request_id"])

    async def _fetch_ledger() -> CreditLedger | None:
        async with AsyncSessionLocal() as session:
            result = await session.execute(
                select(CreditLedger).where(CreditLedger.idempotency_key == f"usage:deduct:{request_id}")
            )
            return result.scalar_one_or_none()

    import asyncio

    ledger_entry = asyncio.run(_fetch_ledger())
    assert ledger_entry is not None
    assert ledger_entry.delta < 0
    assert ledger_entry.reason == "tool_execution"
    assert ledger_entry.source_type == "tool_execute"
    assert ledger_entry.source_ref == request_id
