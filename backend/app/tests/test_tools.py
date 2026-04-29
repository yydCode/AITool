"""工具接口测试。"""

from __future__ import annotations

import asyncio
import base64
import json
from io import BytesIO
from pathlib import Path
from typing import Any, cast
from urllib.parse import urlparse

import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw
from pytest import MonkeyPatch
from sqlalchemy import select

from app.config import settings
from app.core.database import AsyncSessionLocal
from app.models import User
from app.services.providers import (
    ExecutionAsset,
    ImageExecutionResult,
    ProviderExecutionError,
    ProviderNotConfiguredError,
)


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


def _png_data_url(
    *,
    size: tuple[int, int],
    color: tuple[int, int, int, int] | int,
    mode: str = "RGBA",
    rectangle: tuple[int, int, int, int] | None = None,
    rectangle_fill: tuple[int, int, int, int] | int | None = None,
) -> str:
    image = Image.new(mode, size, color)
    if rectangle is not None and rectangle_fill is not None:
        drawer = ImageDraw.Draw(image)
        drawer.rectangle(rectangle, fill=rectangle_fill)

    buffer = BytesIO()
    image.save(buffer, format="PNG")
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def _data_url_from_bytes(payload: bytes, *, mime_type: str = "image/png") -> str:
    """把任意字节负载包装成 data URL, 用于覆盖大体积本地上传场景。"""
    encoded = base64.b64encode(payload).decode("ascii")
    return f"data:{mime_type};base64,{encoded}"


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


def test_background_remover_detail_includes_workspace_parameter_schema(client: TestClient) -> None:
    detail = client.get("/api/v1/tools/background-remover")
    assert detail.status_code == 200
    payload = detail.json()
    options = payload["input_schema"]["properties"]["tool_options"]["properties"]
    assert options["output_format"]["enum"] == ["png", "webp"]
    assert options["recognition_type"]["enum"] == ["general"]
    assert options["edge_processing"]["enum"] == ["auto"]
    assert options["feather_strength"]["minimum"] == 0
    assert options["feather_strength"]["maximum"] == 100
    assert options["keep_original_size"]["type"] == "boolean"


def test_tool_detail_uses_bytedance_model_when_experiment_enabled(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "EXPERIMENT_ALL_IMAGE_TOOLS_WITH_BYTEDANCE", True)

    detail = client.get("/api/v1/tools/background-remover")
    assert detail.status_code == 200
    payload = detail.json()
    assert payload["default_model"] == "doubao-seedream-4-0-250828"

    upscaler_detail = client.get("/api/v1/tools/image-upscaler")
    assert upscaler_detail.status_code == 200
    assert upscaler_detail.json()["default_model"] == "doubao-seedream-4-0-250828"


def test_execute_background_remover_filters_non_fal_options_before_provider_call(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    token = _register_and_get_token(client, email="fal-options@example.com")
    captured: dict[str, Any] = {}

    async def fake_fal_execute(
        self: object,
        *,
        request: object,
        provider_model: str,
        routing_mode: str,
    ) -> ImageExecutionResult:
        del self, provider_model, routing_mode
        request_payload = cast(Any, request)
        captured["tool_options"] = dict(request_payload.tool_options)
        return ImageExecutionResult(
            output_assets=[ExecutionAsset(url="https://cdn.example.com/fal-options.png", role="output")],
            provider="fal",
            provider_model="fal-ai/bria/background/remove",
            routing_mode="primary",
            cost=0.02,
            image_count=1,
            resolution="1024x1024",
        )

    monkeypatch.setattr("app.services.providers.fal_image_provider.FalImageProvider.execute", fake_fal_execute)

    payload = _image_request(
        tool_options={
            "output_format": "WEBP",
            "recognition_type": "general",
            "edge_processing": "auto",
            "feather_strength": 87,
            "keep_original_size": False,
        }
    )
    with client.stream(
        "POST",
        "/api/v1/tools/background-remover/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=payload,
    ) as response:
        assert response.status_code == 200
        _ = _parse_sse_lines(list(response.iter_lines()))

    assert captured["tool_options"] == {"output_format": "webp"}


def test_execute_background_remover_normalizes_workspace_options_in_orchestration(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "EXPERIMENT_ALL_IMAGE_TOOLS_WITH_BYTEDANCE", True)
    token = _register_and_get_token(client, email="bg-normalize@example.com")
    captured: dict[str, Any] = {}

    async def fake_bytedance_execute(
        self: object,
        *,
        request: object,
        provider_model: str,
        routing_mode: str,
    ) -> ImageExecutionResult:
        del self, provider_model, routing_mode
        request_payload = cast(Any, request)
        captured["tool_options"] = dict(request_payload.tool_options)
        return ImageExecutionResult(
            output_assets=[ExecutionAsset(url="https://cdn.example.com/bg-normalize.png", role="output")],
            provider="bytedance",
            provider_model="doubao-seedream-4-0-250828",
            routing_mode="primary",
            cost=0.03,
            image_count=1,
            resolution="1536x1536",
        )

    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        fake_bytedance_execute,
    )

    payload = _image_request(
        tool_options={
            "output_format": "unsupported",
            "recognition_type": "weird",
            "edge_processing": "unknown",
            "feather_strength": 999,
            "keep_original_size": "false",
        }
    )
    cast(dict[str, object], payload["input"])["input_asset"] = {
        "url": "https://example.com/input.png",
        "mime_type": "image/png",
        "filename": "input.png",
        "width": 800,
        "height": 1200,
    }

    with client.stream(
        "POST",
        "/api/v1/tools/background-remover/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=payload,
    ) as response:
        assert response.status_code == 200
        _ = _parse_sse_lines(list(response.iter_lines()))

    tool_options = captured["tool_options"]
    assert tool_options["output_format"] == "png"
    assert tool_options["recognition_type"] == "general"
    assert tool_options["edge_processing"] == "auto"
    assert tool_options["feather_strength"] == 100
    assert tool_options["keep_original_size"] is False
    assert tool_options["size"] == "1408x2048"
    assert tool_options["optimize_prompt_options"] == {"mode": "standard"}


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
        "/api/v1/tools/change-background/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=_image_request(prompt="Remove the coffee cup"),
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "done"]
    provider_trace = cast(dict[str, object], events[-1][1]["provider_trace"])
    assert provider_trace["provider"] == "fal"
    assert provider_trace["routing_mode"] == "fallback"


def test_execute_magic_eraser_uses_strict_prompt_without_helper(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    token = _register_and_get_token(client, email="magic-strict@example.com")
    captured: dict[str, Any] = {}

    async def unexpected_helper(self: object, **_: object) -> object:
        del self
        raise AssertionError("magic-eraser should not invoke the prompt helper")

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
        captured["size"] = str(request_payload.tool_options["size"])
        captured["optimize_prompt_options"] = request_payload.tool_options["optimize_prompt_options"]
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
        unexpected_helper,
    )
    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        fake_bytedance_execute,
    )

    payload = _image_request(prompt="Remove the person wearing white clothes")
    cast(dict[str, object], payload["input"])["input_asset"] = {
        "url": "https://example.com/magic-eraser-input.png",
        "mime_type": "image/png",
        "filename": "magic-eraser-input.png",
        "width": 1536,
        "height": 1024,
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
    assert "Remove only the user-specified target person or object from the image." in captured["prompt"]
    assert "Keep every other visible person, object, background element" in captured["prompt"]
    assert "Do not crop, zoom, reframe, resize, rotate, redraw" in captured["prompt"]
    assert "Target to remove: Remove the person wearing white clothes" in captured["prompt"]
    assert captured["size"] == "1536x1024"
    assert captured["optimize_prompt_options"] == {"mode": "standard"}


def test_execute_magic_eraser_adds_mask_scope_instruction(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    token = _register_and_get_token(client, email="magic-mask@example.com")
    captured: dict[str, Any] = {}

    async def fake_bytedance_execute(
        self: object,
        *,
        request: object,
        provider_model: str,
        routing_mode: str,
    ) -> ImageExecutionResult:
        del self, provider_model, routing_mode
        request_payload = cast(Any, request)
        captured["prompt"] = str(request_payload.prompt)
        captured["mask_asset"] = request_payload.mask_asset
        captured["width"] = request_payload.input_asset.width
        captured["height"] = request_payload.input_asset.height
        cropped_size = (
            cast(int, request_payload.input_asset.width),
            cast(int, request_payload.input_asset.height),
        )
        return ImageExecutionResult(
            output_assets=[
                ExecutionAsset(
                    url=_png_data_url(size=cropped_size, color=(255, 80, 80, 255)),
                    role="output",
                )
            ],
            provider="bytedance",
            provider_model="doubao-seedream-4-0-250828",
            routing_mode="primary",
            cost=0.03,
            image_count=1,
            resolution="1024x1024",
        )

    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        fake_bytedance_execute,
    )

    payload = _image_request(prompt="Remove the person wearing white clothes")
    cast(dict[str, object], payload["input"])["input_asset"] = {
        "url": _png_data_url(size=(200, 200), color=(240, 240, 240, 255)),
        "mime_type": "image/png",
        "filename": "magic-eraser-input.png",
        "width": 200,
        "height": 200,
    }
    cast(dict[str, object], payload["input"])["mask_asset"] = {
        "url": _png_data_url(
            size=(200, 200),
            color=0,
            mode="L",
            rectangle=(70, 50, 130, 140),
            rectangle_fill=255,
        ),
        "mime_type": "image/png",
        "filename": "mask.png",
        "width": 200,
        "height": 200,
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
    assert (
        "Restrict all edits strictly to the masked region. Do not modify pixels outside the mask." in captured["prompt"]
    )
    assert captured["mask_asset"] is None
    assert captured["width"] < 200
    assert captured["height"] < 200
    assert cast(dict[str, object], events[-1][1]["provider_trace"])["provider"] == "bytedance"


@pytest.mark.parametrize(
    ("width", "height", "expected_size"),
    [
        (1536, 1024, "1536x1024"),
        (1024, 1536, "1024x1536"),
        (400, 400, "960x960"),
        (None, None, "1536x1536"),
    ],
)
def test_execute_magic_eraser_uses_bytedance_size_preset(
    client: TestClient,
    monkeypatch: MonkeyPatch,
    width: int | None,
    height: int | None,
    expected_size: str,
) -> None:
    email_slug = expected_size.replace("x", "-")
    token = _register_and_get_token(client, email=f"magic-size-{email_slug}@example.com")
    captured: dict[str, Any] = {}

    async def fake_bytedance_execute(
        self: object,
        *,
        request: object,
        provider_model: str,
        routing_mode: str,
    ) -> ImageExecutionResult:
        del self, provider_model, routing_mode
        request_payload = cast(Any, request)
        captured["size"] = str(request_payload.tool_options["size"])
        captured["optimize_prompt_options"] = request_payload.tool_options["optimize_prompt_options"]
        return ImageExecutionResult(
            output_assets=[ExecutionAsset(url="https://cdn.example.com/magic-eraser-size.png", role="output")],
            provider="bytedance",
            provider_model="doubao-seedream-4-0-250828",
            routing_mode="primary",
            cost=0.03,
            image_count=1,
            resolution=captured["size"],
        )

    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        fake_bytedance_execute,
    )

    payload = _image_request(prompt="Remove the coffee cup")
    input_asset = cast(dict[str, object], cast(dict[str, object], payload["input"])["input_asset"])
    if width is not None and height is not None:
        input_asset["width"] = width
        input_asset["height"] = height

    with client.stream(
        "POST",
        "/api/v1/tools/magic-eraser/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=payload,
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "done"]
    assert captured["size"] == expected_size
    assert captured["optimize_prompt_options"] == {"mode": "standard"}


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
    assert events[-1][1]["message"] == "The image provider failed to process this request."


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


def test_execute_magic_eraser_accepts_large_data_url_input(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    token = _register_and_get_token(client, email="large-data-url@example.com")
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
            output_assets=[ExecutionAsset(url="https://cdn.example.com/large-data-url.png", role="output")],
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

    # 这里故意构造一个超过旧版 250000 字符上限的 data URL,
    # 用来锁住“本地大图上传不能在 schema 层直接 422”这个回归问题。
    large_data_url = _data_url_from_bytes(b"x" * 200_000)
    assert len(large_data_url) > 250_000

    payload = {
        "input": {
            "prompt": "Remove the selected subject only",
            "input_asset": {
                "url": large_data_url,
                "mime_type": "image/png",
                "filename": "large-upload.png",
                "width": 2048,
                "height": 1365,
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
    assert captured["input_url"] == large_data_url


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


def test_execute_background_remover_uses_bytedance_in_experiment_mode(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "EXPERIMENT_ALL_IMAGE_TOOLS_WITH_BYTEDANCE", True)
    token = _register_and_get_token(client, email="bd-background@example.com")
    captured: dict[str, Any] = {}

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
        captured["size"] = str(request_payload.tool_options["size"])
        captured["optimize_prompt_options"] = request_payload.tool_options["optimize_prompt_options"]
        return ImageExecutionResult(
            output_assets=[ExecutionAsset(url="https://cdn.example.com/background.png", role="output")],
            provider="bytedance",
            provider_model=provider_model,
            routing_mode=cast(Any, routing_mode),
            cost=0.03,
            image_count=1,
            resolution=captured["size"],
        )

    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        fake_bytedance_execute,
    )

    payload = _image_request()
    cast(dict[str, object], payload["input"])["input_asset"] = {
        "url": "https://example.com/input.png",
        "mime_type": "image/png",
        "filename": "input.png",
        "width": 700,
        "height": 900,
    }

    with client.stream(
        "POST",
        "/api/v1/tools/background-remover/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=payload,
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "done"]
    done_event = events[-1][1]
    assert cast(dict[str, object], done_event["provider_trace"])["provider"] == "bytedance"
    assert "Remove only the background and keep the subject unchanged." in captured["prompt"]
    assert "Never truncate or omit connected subject parts." in captured["prompt"]
    assert "Do not redraw, beautify, relight, restyle, crop, duplicate, deform" in captured["prompt"]
    assert "Do not add borders, frames, paper textures, decorative backdrops" in captured["prompt"]
    assert captured["size"] == "1600x2048"
    assert captured["optimize_prompt_options"] == {"mode": "standard"}


def test_execute_background_remover_experiment_scales_small_images_to_valid_bytedance_size(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "EXPERIMENT_ALL_IMAGE_TOOLS_WITH_BYTEDANCE", True)
    token = _register_and_get_token(client, email="bd-background-small@example.com")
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
        captured["size"] = str(request_payload.tool_options["size"])
        return ImageExecutionResult(
            output_assets=[ExecutionAsset(url="https://cdn.example.com/background-small.png", role="output")],
            provider="bytedance",
            provider_model="doubao-seedream-4-0-250828",
            routing_mode="primary",
            cost=0.03,
            image_count=1,
            resolution=captured["size"],
        )

    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        fake_bytedance_execute,
    )

    payload = _image_request()
    cast(dict[str, object], payload["input"])["input_asset"] = {
        "url": "https://example.com/input-small.png",
        "mime_type": "image/png",
        "filename": "input-small.png",
        "width": 400,
        "height": 400,
    }

    with client.stream(
        "POST",
        "/api/v1/tools/background-remover/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=payload,
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "done"]
    assert captured["size"] == "2048x2048"


def test_execute_background_remover_experiment_uses_quality_fallback_size_without_dimensions(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "EXPERIMENT_ALL_IMAGE_TOOLS_WITH_BYTEDANCE", True)
    token = _register_and_get_token(client, email="bd-background-fallback-size@example.com")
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
        captured["size"] = str(request_payload.tool_options["size"])
        return ImageExecutionResult(
            output_assets=[ExecutionAsset(url="https://cdn.example.com/background-fallback.png", role="output")],
            provider="bytedance",
            provider_model="doubao-seedream-4-0-250828",
            routing_mode="primary",
            cost=0.03,
            image_count=1,
            resolution=captured["size"],
        )

    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        fake_bytedance_execute,
    )

    with client.stream(
        "POST",
        "/api/v1/tools/background-remover/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=_image_request(),
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "done"]
    assert captured["size"] == "2048x2048"


def test_execute_background_remover_experiment_retries_bytedance_download_timeout(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "EXPERIMENT_ALL_IMAGE_TOOLS_WITH_BYTEDANCE", True)
    token = _register_and_get_token(client, email="bd-background-retry@example.com")
    calls = {"count": 0}

    async def fake_sleep(_: float) -> None:
        return None

    async def flaky_bytedance_execute(
        self: object,
        *,
        request: object,
        provider_model: str,
        routing_mode: str,
    ) -> ImageExecutionResult:
        del self, request, provider_model, routing_mode
        calls["count"] += 1
        if calls["count"] == 1:
            raise ProviderExecutionError(
                '{"error":{"code":"InvalidParameter","message":"Timeout while downloading '
                'url=http://103.183.3.74/api/v1/public-assets/demo.png"}}'
            )
        return ImageExecutionResult(
            output_assets=[ExecutionAsset(url="https://cdn.example.com/background-retry.png", role="output")],
            provider="bytedance",
            provider_model="doubao-seedream-4-0-250828",
            routing_mode="primary",
            cost=0.03,
            image_count=1,
            resolution="960x960",
        )

    monkeypatch.setattr("app.services.tool_service.asyncio.sleep", fake_sleep)
    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        flaky_bytedance_execute,
    )

    payload = _image_request()
    cast(dict[str, object], payload["input"])["input_asset"] = {
        "url": "https://example.com/input-small.png",
        "mime_type": "image/png",
        "filename": "input-small.png",
        "width": 400,
        "height": 400,
    }

    with client.stream(
        "POST",
        "/api/v1/tools/background-remover/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=payload,
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "done"]
    assert calls["count"] == 2


def test_execute_image_upscaler_uses_bytedance_in_experiment_mode(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "EXPERIMENT_ALL_IMAGE_TOOLS_WITH_BYTEDANCE", True)
    token = _register_and_get_token(client, email="bd-upscaler@example.com")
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
        captured["prompt"] = str(request_payload.prompt)
        captured["size"] = str(request_payload.tool_options["size"])
        return ImageExecutionResult(
            output_assets=[ExecutionAsset(url="https://cdn.example.com/upscaled-bd.png", role="output")],
            provider="bytedance",
            provider_model=provider_model,
            routing_mode=cast(Any, routing_mode),
            cost=0.04,
            image_count=1,
            resolution=captured["size"],
        )

    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        fake_bytedance_execute,
    )

    payload = _image_request(tool_options={"scale": 4})
    cast(dict[str, object], payload["input"])["input_asset"] = {
        "url": "https://example.com/input.png",
        "mime_type": "image/png",
        "filename": "input.png",
        "width": 512,
        "height": 256,
    }

    with client.stream(
        "POST",
        "/api/v1/tools/image-upscaler/execute",
        headers={"Authorization": f"Bearer {token}"},
        json=payload,
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "done"]
    done_event = events[-1][1]
    assert cast(dict[str, object], done_event["provider_trace"])["provider"] == "bytedance"
    assert "Enhance clarity and sharpness" in captured["prompt"]
    assert "approximate 4x upscale" in captured["prompt"]
    assert captured["size"] == "2048x1024"


def test_execute_image_tool_experiment_disables_fallback(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "EXPERIMENT_ALL_IMAGE_TOOLS_WITH_BYTEDANCE", True)
    token = _register_and_get_token(client, email="bd-no-fallback@example.com")
    captured: dict[str, str] = {}

    async def unexpected_helper(self: object, **_: object) -> object:
        del self
        raise AssertionError("magic-eraser should not invoke the prompt helper in experiment mode")

    async def fail_bytedance(
        self: object,
        *,
        request: object,
        provider_model: str,
        routing_mode: str,
    ) -> ImageExecutionResult:
        del self
        request_payload = cast(Any, request)
        captured["prompt"] = str(request_payload.prompt)
        captured["size"] = str(request_payload.tool_options["size"])
        del provider_model, routing_mode
        raise ProviderNotConfiguredError("BYTEDANCE_IMAGE_API_KEY is not configured")

    async def unexpected_fal_execute(self: object, **_: object) -> ImageExecutionResult:
        del self
        raise AssertionError("fal fallback should be disabled in bytedance-all experiment mode")

    monkeypatch.setattr(
        "app.services.providers.llm_helper_provider.LLMHelperProvider.rewrite_prompt",
        unexpected_helper,
    )
    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.ByteDanceImageProvider.execute",
        fail_bytedance,
    )
    monkeypatch.setattr(
        "app.services.providers.fal_image_provider.FalImageProvider.execute",
        unexpected_fal_execute,
    )

    with client.stream(
        "POST",
        "/api/v1/tools/magic-eraser/execute",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "input": {
                "input_asset": {
                    "url": "https://example.com/magic-eraser-input.png",
                    "mime_type": "image/png",
                    "filename": "magic-eraser-input.png",
                    "width": 1024,
                    "height": 1536,
                },
                "prompt": "Remove the coffee cup",
                "tool_options": {},
            }
        },
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "error"]
    assert "Remove only the user-specified target person or object from the image." in captured["prompt"]
    assert "Target to remove: Remove the coffee cup" in captured["prompt"]
    assert captured["size"] == "1024x1536"
    assert events[-1][1]["code"] == "IMAGE_PROVIDER_FAILED"
    assert events[-1][1]["message"] == "The image provider failed to process this request."


def test_execute_image_tool_error_event_localizes_with_x_locale(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    token = _register_and_get_token(client, email="provider-error-zh@example.com")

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
        headers={"Authorization": f"Bearer {token}", "X-Locale": "zh-CN"},
        json=_image_request(),
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "error"]
    assert events[-1][1]["code"] == "IMAGE_PROVIDER_FAILED"
    assert events[-1][1]["message"] == "图片供应商处理失败, 请稍后重试。"


def test_execute_image_tool_error_event_localizes_with_french_locale(
    client: TestClient,
    monkeypatch: MonkeyPatch,
) -> None:
    token = _register_and_get_token(client, email="provider-error-fr@example.com")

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
        headers={"Authorization": f"Bearer {token}", "X-Locale": "fr-FR"},
        json=_image_request(),
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "error"]
    assert events[-1][1]["code"] == "IMAGE_PROVIDER_FAILED"
    assert events[-1][1]["message"] == "Le fournisseur d'images n'a pas pu traiter cette requete."


def test_validation_error_localizes_with_x_locale(client: TestClient) -> None:
    token = _register_and_get_token(client, email="validation-zh@example.com")

    response = client.post(
        "/api/v1/tools/background-remover/execute",
        headers={"Authorization": f"Bearer {token}", "X-Locale": "zh-CN"},
        json={"input": {}},
    )

    assert response.status_code == 422
    assert response.json()["detail"] == "请求参数不合法, 请检查提交内容后重试。"


def test_validation_error_localizes_with_spanish_accept_language(client: TestClient) -> None:
    token = _register_and_get_token(client, email="validation-es@example.com")

    response = client.post(
        "/api/v1/tools/background-remover/execute",
        headers={"Authorization": f"Bearer {token}", "Accept-Language": "es-ES,es;q=0.9"},
        json={"input": {}},
    )

    assert response.status_code == 422
    assert response.json()["detail"] == (
        "La carga útil de la solicitud no es válida. "
        "Revisa los campos enviados e inténtalo de nuevo."
    )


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

    history = client.get("/api/v1/users/me/history", headers={"Authorization": f"Bearer {token}"})
    assert history.status_code == 200
    history_payload = history.json()
    assert history_payload["total"] == 1
    assert history_payload["items"][0]["tool_slug"] == "image-upscaler"
