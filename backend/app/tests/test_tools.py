"""工具接口测试。"""

from __future__ import annotations

import asyncio
import json
from pathlib import Path
from typing import Any, cast
from urllib.parse import urlparse

from fastapi.testclient import TestClient
from pytest import MonkeyPatch
from sqlalchemy import select

from app.config import settings
from app.core.database import AsyncSessionLocal
from app.models import User
from app.services.providers import ExecutionAsset, ImageExecutionResult, ProviderNotConfiguredError


async def _set_user_credits(email: str, credits: int) -> None:
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        if user is None:
            return

        user.credits = credits
        await session.commit()


def _register_and_get_token(client: TestClient, email: str = "tool@example.com") -> str:
    register = client.post(
        "/api/v1/auth/register",
        json={"email": email, "name": "Tool User", "password": "password123"},
    )
    assert register.status_code == 200
    return str(register.json()["access_token"])


def _parse_sse_lines(lines: list[str]) -> list[tuple[str, dict[str, object]]]:
    events: list[tuple[str, dict[str, object]]] = []
    current_event: str | None = None
    current_data: dict[str, object] | None = None

    for line in lines:
        if line.startswith("event: "):
            current_event = line.replace("event: ", "", 1)
        if line.startswith("data: "):
            current_data = cast(dict[str, object], json.loads(line.replace("data: ", "", 1)))
        if not line and current_event and current_data is not None:
            events.append((current_event, current_data))
            current_event = None
            current_data = None

    return events


def _image_request(prompt: str | None = None, tool_options: dict[str, Any] | None = None) -> dict[str, object]:
    payload: dict[str, object] = {
        "input": {
            "input_asset": {
                "url": "https://example.com/input.png",
                "mime_type": "image/png",
                "filename": "input.png",
            },
            "tool_options": tool_options or {},
        }
    }
    if prompt is not None:
        cast(dict[str, object], payload["input"])["prompt"] = prompt
    return payload


def test_tools_list_and_detail(client: TestClient) -> None:
    response = client.get("/api/v1/tools")
    assert response.status_code == 200
    data = response.json()
    assert [item["slug"] for item in data] == [
        "background-remover",
        "image-upscaler",
        "magic-eraser",
        "change-background",
        "watermark-remover",
        "text-generator",
    ]

    detail = client.get("/api/v1/tools/background-remover")
    assert detail.status_code == 200
    payload = detail.json()
    assert payload["mode"] == "image"
    assert payload["default_model"] == "fal-ai/bria/background/remove"


def test_execute_background_remover_success(client: TestClient, monkeypatch: MonkeyPatch) -> None:
    token = _register_and_get_token(client)

    async def fake_execute(
        self: object,
        *,
        request: object,
        provider_model: str,
        routing_mode: str,
    ) -> ImageExecutionResult:
        del self, request
        return ImageExecutionResult(
            output_assets=[
                ExecutionAsset(
                    url="https://cdn.example.com/output.png",
                    role="output",
                    width=1024,
                    height=1024,
                )
            ],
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
        json=_image_request(),
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "done"]
    done_event = events[-1][1]
    assert done_event["status"] == "success"
    assert cast(dict[str, object], done_event["provider_trace"])["provider"] == "fal"
    assert cast(list[dict[str, object]], done_event["output_assets"])[0]["url"] == "https://cdn.example.com/output.png"


def test_execute_image_tool_falls_back_to_fal(client: TestClient, monkeypatch: MonkeyPatch) -> None:
    token = _register_and_get_token(client, email="fallback@example.com")

    async def fail_bytedance(self: object, **_: object) -> ImageExecutionResult:
        del self
        raise ProviderNotConfiguredError("bytedance is not configured")

    async def fake_fal_execute(
        self: object,
        *,
        request: object,
        provider_model: str,
        routing_mode: str,
    ) -> ImageExecutionResult:
        del self, request
        return ImageExecutionResult(
            output_assets=[ExecutionAsset(url="https://cdn.example.com/fallback.png", role="output")],
            provider="fal",
            provider_model=provider_model,
            routing_mode=cast(Any, routing_mode),
            cost=0.04,
            image_count=1,
            resolution=None,
        )

    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        fail_bytedance,
    )
    monkeypatch.setattr("app.services.providers.fal_image_provider.FalImageProvider.execute", fake_fal_execute)

    with client.stream(
        "POST",
        "/api/v1/tools/magic-eraser/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=_image_request(prompt="Remove the coffee cup"),
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "done"]
    provider_trace = cast(dict[str, object], events[-1][1]["provider_trace"])
    assert provider_trace["provider"] == "fal"
    assert provider_trace["routing_mode"] == "fallback"


def test_execute_image_tool_uses_original_prompt_when_helper_fails(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    token = _register_and_get_token(client, email="helper-fallback@example.com")
    captured: dict[str, str] = {}

    async def fail_helper(self: object, **_: object) -> object:
        del self
        raise RuntimeError("helper unavailable")

    async def fake_bytedance_execute(
        self: object,
        *,
        request: object,
        provider_model: str,
        routing_mode: str,
    ) -> ImageExecutionResult:
        del self
        request_payload = cast(Any, request)
        captured["prompt"] = str(request_payload.prompt)
        return ImageExecutionResult(
            output_assets=[ExecutionAsset(url="https://cdn.example.com/magic-eraser.png", role="output")],
            provider="bytedance",
            provider_model=provider_model,
            routing_mode=cast(Any, routing_mode),
            cost=0.03,
            image_count=1,
            resolution="1024x1024",
        )

    monkeypatch.setattr(
        "app.services.providers.llm_helper_provider.LLMHelperProvider.rewrite_prompt",
        fail_helper,
    )
    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        fake_bytedance_execute,
    )

    with client.stream(
        "POST",
        "/api/v1/tools/magic-eraser/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=_image_request(prompt="Remove the coffee cup"),
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "done"]
    assert captured["prompt"] == "Remove the coffee cup"


def test_execute_image_tool_returns_error_event_when_provider_is_unavailable(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    token = _register_and_get_token(client, email="provider-error@example.com")

    async def fail_execute(self: object, **_: object) -> ImageExecutionResult:
        del self
        raise ProviderNotConfiguredError("FAL_API_KEY is not configured")

    monkeypatch.setattr(
        "app.services.providers.fal_image_provider.FalImageProvider.execute",
        fail_execute,
    )

    with client.stream(
        "POST",
        "/api/v1/tools/background-remover/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=_image_request(),
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "error"]
    assert events[-1][1]["code"] == "IMAGE_PROVIDER_FAILED"
    assert events[-1][1]["message"] == "FAL_API_KEY is not configured"


def test_execute_bytedance_promotes_data_url_to_public_asset(
    client: TestClient,
    monkeypatch: MonkeyPatch,
    tmp_path: Path,
) -> None:
    token = _register_and_get_token(client, email="public-asset@example.com")
    monkeypatch.setattr(settings, "PUBLIC_ASSET_DIR", str(tmp_path))
    monkeypatch.setattr(settings, "PUBLIC_ASSET_BASE_URL", "https://public.example.com")

    captured: dict[str, str] = {}

    async def fake_bytedance_execute(
        self: object,
        *,
        request: object,
        provider_model: str,
        routing_mode: str,
    ) -> ImageExecutionResult:
        del self
        request_payload = cast(Any, request)
        captured["input_url"] = str(request_payload.input_asset.url)
        return ImageExecutionResult(
            output_assets=[ExecutionAsset(url="https://cdn.example.com/bytedance.png", role="output")],
            provider="bytedance",
            provider_model=provider_model,
            routing_mode=cast(Any, routing_mode),
            cost=0.05,
            image_count=1,
            resolution=None,
        )

    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        fake_bytedance_execute,
    )

    payload = {
        "input": {
            "input_asset": {
                "url": "data:image/png;base64,aGVsbG8=",
                "mime_type": "image/png",
                "filename": "sample.png",
            },
        }
    }

    with client.stream(
        "POST",
        "/api/v1/tools/magic-eraser/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=payload,
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "done"]
    public_asset_url = captured["input_url"]
    assert public_asset_url.startswith("https://public.example.com/api/v1/public-assets/")

    asset_response = client.get(urlparse(public_asset_url).path)
    assert asset_response.status_code == 200
    assert asset_response.content == b"hello"
    assert asset_response.headers["content-type"].startswith("image/png")


def test_execute_bytedance_keeps_data_url_for_local_base_url(
    client: TestClient,
    monkeypatch: MonkeyPatch,
    tmp_path: Path,
) -> None:
    token = _register_and_get_token(client, email="local-base-url@example.com")
    monkeypatch.setattr(settings, "PUBLIC_ASSET_DIR", str(tmp_path))
    monkeypatch.setattr(settings, "PUBLIC_ASSET_BASE_URL", None)

    captured: dict[str, str] = {}

    async def fake_bytedance_execute(
        self: object,
        *,
        request: object,
        provider_model: str,
        routing_mode: str,
    ) -> ImageExecutionResult:
        del self, provider_model, routing_mode
        request_payload = cast(Any, request)
        captured["input_url"] = str(request_payload.input_asset.url)
        return ImageExecutionResult(
            output_assets=[ExecutionAsset(url="https://cdn.example.com/bytedance.png", role="output")],
            provider="bytedance",
            provider_model="doubao-seedream-4-0-250828",
            routing_mode="primary",
            cost=0.05,
            image_count=1,
            resolution=None,
        )

    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        fake_bytedance_execute,
    )

    payload = {
        "input": {
            "input_asset": {
                "url": "data:image/png;base64,aGVsbG8=",
                "mime_type": "image/png",
                "filename": "sample.png",
            },
        }
    }

    with client.stream(
        "POST",
        "/api/v1/tools/magic-eraser/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=payload,
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "done"]
    assert captured["input_url"] == "data:image/png;base64,aGVsbG8="


def test_execute_tool_insufficient_credits(client: TestClient) -> None:
    email = "credits@example.com"
    token = _register_and_get_token(client, email=email)
    asyncio.run(_set_user_credits(email=email, credits=0))

    with client.stream(
        "POST",
        "/api/v1/tools/background-remover/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=_image_request(),
    ) as response:
        events = _parse_sse_lines(list(response.iter_lines()))

    assert events[0][0] == "error"
    assert events[0][1]["code"] == "INSUFFICIENT_CREDITS"


def test_usage_list_after_image_execution(client: TestClient, monkeypatch: MonkeyPatch) -> None:
    token = _register_and_get_token(client, email="usage@example.com")

    async def fake_execute(
        self: object,
        *,
        request: object,
        provider_model: str,
        routing_mode: str,
    ) -> ImageExecutionResult:
        del self, request
        return ImageExecutionResult(
            output_assets=[
                ExecutionAsset(
                    url="https://cdn.example.com/upscaled.png",
                    role="output",
                    width=2048,
                    height=2048,
                )
            ],
            provider="fal",
            provider_model=provider_model,
            routing_mode=cast(Any, routing_mode),
            cost=0.03,
            image_count=1,
            resolution="2048x2048",
        )

    monkeypatch.setattr("app.services.providers.fal_image_provider.FalImageProvider.execute", fake_execute)

    client.post(
        "/api/v1/tools/image-upscaler/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=_image_request(tool_options={"scale": 4}),
    )

    usage = client.get("/api/v1/users/me/usage", headers={"Authorization": f"Bearer {token}"})
    assert usage.status_code == 200
    payload = usage.json()
    assert payload["total"] == 1
    assert payload["items"][0]["tool_slug"] == "image-upscaler"
    assert payload["items"][0]["provider"] == "fal"
    assert payload["items"][0]["image_count"] == 1
    assert payload["items"][0]["resolution"] == "2048x2048"
