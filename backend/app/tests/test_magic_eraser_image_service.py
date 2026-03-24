"""Magic Eraser 局部裁剪与回贴逻辑测试。"""

from __future__ import annotations

import asyncio
import base64
from io import BytesIO
from typing import cast

from PIL import Image, ImageDraw

from app.services.magic_eraser_image_service import MagicEraserImageService
from app.services.providers.models import ExecutionAsset, ImageExecutionRequest, ImageExecutionResult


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


def _load_png_data_url(value: str) -> Image.Image:
    _, encoded = value.split(",", 1)
    payload = base64.b64decode(encoded)
    with Image.open(BytesIO(payload)) as image:
        return image.convert("RGBA")


def test_prepare_local_edit_crops_masked_region_for_bytedance() -> None:
    service = MagicEraserImageService()
    request = ImageExecutionRequest(
        tool_slug="magic-eraser",
        prompt="Remove the selected person only",
        negative_prompt=None,
        input_asset=ExecutionAsset(
            url=_png_data_url(size=(200, 200), color=(240, 240, 240, 255)),
            role="input",
            mime_type="image/png",
            filename="source.png",
            width=200,
            height=200,
        ),
        mask_asset=ExecutionAsset(
            url=_png_data_url(
                size=(200, 200),
                color=0,
                mode="L",
                rectangle=(70, 50, 130, 140),
                rectangle_fill=255,
            ),
            role="mask",
            mime_type="image/png",
            filename="mask.png",
            width=200,
            height=200,
        ),
        tool_options={"output_format": "png"},
    )

    prepared = asyncio.run(service.prepare_local_edit(request))

    assert prepared is not None
    prepared_request, plan = prepared
    assert prepared_request.mask_asset is None
    assert prepared_request.input_asset.width is not None
    assert prepared_request.input_asset.height is not None
    assert prepared_request.input_asset.width < 200
    assert prepared_request.input_asset.height < 200
    assert plan.crop_box[0] <= 70
    assert plan.crop_box[1] <= 50
    assert plan.crop_box[2] >= 130
    assert plan.crop_box[3] >= 140


def test_composite_result_only_replaces_masked_area() -> None:
    service = MagicEraserImageService()
    request = ImageExecutionRequest(
        tool_slug="magic-eraser",
        prompt="Remove the selected person only",
        negative_prompt=None,
        input_asset=ExecutionAsset(
            url=_png_data_url(size=(200, 200), color=(240, 240, 240, 255)),
            role="input",
            mime_type="image/png",
            filename="source.png",
            width=200,
            height=200,
        ),
        mask_asset=ExecutionAsset(
            url=_png_data_url(
                size=(200, 200),
                color=0,
                mode="L",
                rectangle=(70, 50, 130, 140),
                rectangle_fill=255,
            ),
            role="mask",
            mime_type="image/png",
            filename="mask.png",
            width=200,
            height=200,
        ),
        tool_options={"output_format": "png"},
    )

    prepared = asyncio.run(service.prepare_local_edit(request))
    assert prepared is not None
    prepared_request, plan = prepared

    provider_result = ImageExecutionResult(
        output_assets=[
            ExecutionAsset(
                url=_png_data_url(
                    size=(
                        int(prepared_request.input_asset.width or 1),
                        int(prepared_request.input_asset.height or 1),
                    ),
                    color=(255, 0, 0, 255),
                ),
                role="output",
            )
        ],
        provider="bytedance",
        provider_model="doubao-seedream-4-0-250828",
        routing_mode="primary",
        resolution=None,
    )

    composited = asyncio.run(
        service.composite_result(plan=plan, provider_result=provider_result)
    )
    output_image = _load_png_data_url(composited.output_assets[0].url)
    selected_pixel = cast(tuple[int, int, int, int], output_image.getpixel((100, 90)))[:3]
    background_pixel = cast(tuple[int, int, int, int], output_image.getpixel((20, 20)))[:3]

    assert output_image.size == (200, 200)
    assert selected_pixel == (255, 0, 0)
    assert background_pixel == (240, 240, 240)
