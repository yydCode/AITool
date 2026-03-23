"""字节官方图片 provider 测试."""

from __future__ import annotations

from typing import Any

import httpx
import pytest

from app.services.providers import ByteDanceImageProvider, ExecutionAsset, ImageExecutionRequest


class _DummyAsyncClient:
    def __init__(self, *, response: httpx.Response, capture: dict[str, Any], **_: Any) -> None:
        self._response = response
        self._capture = capture

    async def __aenter__(self) -> _DummyAsyncClient:
        return self

    async def __aexit__(self, exc_type: object, exc: object, tb: object) -> None:
        del exc_type, exc, tb

    async def post(self, url: str, *, headers: dict[str, str], json: dict[str, Any]) -> httpx.Response:
        self._capture["url"] = url
        self._capture["headers"] = headers
        self._capture["json"] = json
        return self._response


@pytest.mark.asyncio
async def test_bytedance_provider_uses_official_payload(monkeypatch: pytest.MonkeyPatch) -> None:
    capture: dict[str, Any] = {}
    response = httpx.Response(
        200,
        request=httpx.Request(
            "POST",
            "https://ark.cn-beijing.volces.com/api/v3/images/generations",
        ),
        json={
            "data": [
                {
                    "url": "https://cdn.example.com/result.png",
                    "width": 1024,
                    "height": 1024,
                }
            ],
            "usage": {"input_tokens": 12, "output_tokens": 34},
        },
    )

    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.httpx.AsyncClient",
        lambda **kwargs: _DummyAsyncClient(response=response, capture=capture, **kwargs),
    )

    provider = ByteDanceImageProvider()
    provider.api_key = "test-bytedance-key"
    provider.api_url = "https://ark.cn-beijing.volces.com/api/v3/images/generations"

    result = await provider.execute(
        request=ImageExecutionRequest(
            tool_slug="magic-eraser",
            prompt="移除桌面上的咖啡杯, 补全桌面纹理.",
            negative_prompt=None,
            input_asset=ExecutionAsset(
                url="data:image/png;base64,aGVsbG8=",
                role="input",
                mime_type="image/png",
            ),
            tool_options={
                "seed": 7,
                "guidance_scale": 4.5,
                "optimize_prompt_options": {"mode": "standard"},
            },
        ),
        provider_model="doubao-seedream-4-0-250828",
        routing_mode="primary",
    )

    assert capture["url"] == "https://ark.cn-beijing.volces.com/api/v3/images/generations"
    assert capture["headers"]["Authorization"] == "Bearer test-bytedance-key"
    assert capture["json"]["model"] == "doubao-seedream-4-0-250828"
    assert capture["json"]["prompt"] == "移除桌面上的咖啡杯, 补全桌面纹理."
    assert capture["json"]["image"] == ["aGVsbG8="]
    assert capture["json"]["response_format"] == "url"
    assert capture["json"]["size"] == "1024x1024"
    assert capture["json"]["seed"] == 7
    assert capture["json"]["guidance_scale"] == 4.5
    assert capture["json"]["optimize_prompt_options"] == {"mode": "standard"}
    assert capture["json"]["watermark"] is False

    assert result.provider == "bytedance"
    assert result.provider_model == "doubao-seedream-4-0-250828"
    assert result.input_tokens == 12
    assert result.output_tokens == 34
    assert result.output_assets[0].url == "https://cdn.example.com/result.png"
    assert result.resolution == "1024x1024"


@pytest.mark.asyncio
async def test_bytedance_provider_accepts_b64_json_response(monkeypatch: pytest.MonkeyPatch) -> None:
    capture: dict[str, Any] = {}
    response = httpx.Response(
        200,
        request=httpx.Request(
            "POST",
            "https://ark.cn-beijing.volces.com/api/v3/images/generations",
        ),
        json={
            "data": [
                {
                    "b64_json": "ZmFrZS1pbWFnZS1iYXNlNjQ=",
                }
            ]
        },
    )

    monkeypatch.setattr(
        "app.services.providers.bytedance_image_provider.httpx.AsyncClient",
        lambda **kwargs: _DummyAsyncClient(response=response, capture=capture, **kwargs),
    )

    provider = ByteDanceImageProvider()
    provider.api_key = "test-bytedance-key"
    provider.api_url = "https://ark.cn-beijing.volces.com/api/v3/images/generations"

    result = await provider.execute(
        request=ImageExecutionRequest(
            tool_slug="change-background",
            prompt="把背景替换成明亮高级的电商影棚.",
            negative_prompt=None,
            input_asset=ExecutionAsset(
                url="https://example.com/input.png",
                role="input",
                mime_type="image/png",
            ),
            tool_options={"size": "1536x1536"},
        ),
        provider_model="doubao-seedream-4-0-250828",
        routing_mode="primary",
    )

    assert capture["json"]["image"] == ["https://example.com/input.png"]
    assert result.output_assets[0].url == "data:image/png;base64,ZmFrZS1pbWFnZS1iYXNlNjQ="
    assert result.output_assets[0].width == 1536
    assert result.output_assets[0].height == 1536
    assert result.resolution == "1536x1536"
