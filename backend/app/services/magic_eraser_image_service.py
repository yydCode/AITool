"""Magic Eraser 局部裁剪与结果回贴服务。"""

from __future__ import annotations

import base64
import binascii
from dataclasses import dataclass
from io import BytesIO
from math import ceil
from typing import cast
from urllib.parse import unquote_to_bytes

import httpx
import structlog
from PIL import Image, ImageFilter, ImageOps

from app.config import settings
from app.services.providers.models import (
    AssetRole,
    ExecutionAsset,
    ImageExecutionRequest,
    ImageExecutionResult,
    ProviderExecutionError,
)

logger = structlog.get_logger()

_MASK_SELECTION_THRESHOLD = 8
_CROP_PADDING_RATIO = 0.18
_MIN_CROP_PADDING_PX = 48
_MAX_CROP_PADDING_PX = 192
_COMPOSITE_MASK_BLUR_RADIUS = 4


@dataclass(slots=True)
class MagicEraserCompositePlan:
    """记录一次局部编辑的原图、遮罩和裁剪区域。"""

    source_image: Image.Image
    mask_image: Image.Image
    crop_box: tuple[int, int, int, int]
    source_filename: str | None


class MagicEraserImageService:
    """为 ByteDance-only 的 Magic Eraser 提供局部编辑能力。

    当前字节官方图片接口不会消费 `mask_asset`。
    因此这里采用“本地裁剪 -> 模型只处理局部视窗 -> 再按遮罩贴回原图”的方式,
    从而在不引入额外 provider 的前提下, 尽量兑现“只改选区, 其他不变”的产品语义。
    """

    def __init__(self) -> None:
        self.timeout_seconds = settings.IMAGE_PROVIDER_TIMEOUT_SECONDS

    async def prepare_local_edit(
        self,
        request: ImageExecutionRequest,
    ) -> tuple[ImageExecutionRequest, MagicEraserCompositePlan] | None:
        """把带遮罩的整图请求转换为局部裁剪请求。"""
        if request.mask_asset is None:
            return None

        source_image = await self._load_image(asset=request.input_asset, mode="RGBA")
        mask_image = await self._load_image(asset=request.mask_asset, mode="L")
        normalized_mask = self._normalize_mask_size(mask_image=mask_image, target_size=source_image.size)
        selection_box = self._find_selected_bbox(mask_image=normalized_mask)
        if selection_box is None:
            raise ProviderExecutionError("magic eraser mask does not contain any selected pixels")

        crop_box = self._expand_crop_box(selection_box=selection_box, image_size=source_image.size)
        cropped_image = source_image.crop(crop_box)
        cropped_asset = self._image_to_data_asset(
            image=cropped_image,
            role="input",
            filename=self._build_cropped_filename(request.input_asset.filename),
        )

        logger.info(
            "magic_eraser_local_crop_prepared",
            crop_box=crop_box,
            original_width=source_image.width,
            original_height=source_image.height,
            cropped_width=cropped_image.width,
            cropped_height=cropped_image.height,
        )

        return (
            ImageExecutionRequest(
                tool_slug=request.tool_slug,
                prompt=request.prompt,
                negative_prompt=request.negative_prompt,
                input_asset=cropped_asset,
                # ByteDance 当前不会消费 mask, 这里不再继续下传,
                # 避免制造“模型真的理解了 mask”的错误信号。
                mask_asset=None,
                tool_options=request.tool_options.copy(),
            ),
            MagicEraserCompositePlan(
                source_image=source_image,
                mask_image=normalized_mask,
                crop_box=crop_box,
                source_filename=request.input_asset.filename,
            ),
        )

    async def composite_result(
        self,
        *,
        plan: MagicEraserCompositePlan,
        provider_result: ImageExecutionResult,
    ) -> ImageExecutionResult:
        """把局部编辑结果按原始遮罩贴回整图。"""
        output_assets: list[ExecutionAsset] = []
        for index, asset in enumerate(provider_result.output_assets):
            edited_crop = await self._load_image(asset=asset, mode="RGBA")
            composited = self._composite_single_result(plan=plan, edited_crop=edited_crop)
            output_assets.append(
                self._image_to_data_asset(
                    image=composited,
                    role="output",
                    filename=self._build_output_filename(plan.source_filename, index=index),
                )
            )

        return ImageExecutionResult(
            output_assets=output_assets,
            provider=provider_result.provider,
            provider_model=provider_result.provider_model,
            routing_mode=provider_result.routing_mode,
            cost=provider_result.cost,
            input_tokens=provider_result.input_tokens,
            output_tokens=provider_result.output_tokens,
            image_count=len(output_assets),
            resolution=f"{plan.source_image.width}x{plan.source_image.height}",
            raw_response=provider_result.raw_response,
        )

    def _composite_single_result(
        self,
        *,
        plan: MagicEraserCompositePlan,
        edited_crop: Image.Image,
    ) -> Image.Image:
        """仅替换用户选中的区域, 确保选区外像素保持原图。"""
        left, top, right, bottom = plan.crop_box
        target_width = right - left
        target_height = bottom - top
        resized_crop = ImageOps.exif_transpose(edited_crop).convert("RGBA").resize(
            (target_width, target_height),
            Image.Resampling.LANCZOS,
        )

        base_image = plan.source_image.copy()
        original_crop = base_image.crop(plan.crop_box)
        raw_mask = plan.mask_image.crop(plan.crop_box)
        thresholded_mask = raw_mask.point(
            lambda pixel: 255 if pixel >= _MASK_SELECTION_THRESHOLD else 0
        )
        feathered_mask = thresholded_mask.filter(
            ImageFilter.GaussianBlur(radius=_COMPOSITE_MASK_BLUR_RADIUS)
        )

        blended_crop = Image.composite(resized_crop, original_crop, feathered_mask)
        base_image.paste(blended_crop, (left, top))
        return base_image

    async def _load_image(self, *, asset: ExecutionAsset, mode: str) -> Image.Image:
        payload = await self._read_asset_bytes(asset=asset)
        try:
            with Image.open(BytesIO(payload)) as image:
                normalized = ImageOps.exif_transpose(image).convert(mode)
        except OSError as exc:
            raise ProviderExecutionError("asset is not a readable image") from exc

        return normalized

    async def _read_asset_bytes(self, *, asset: ExecutionAsset) -> bytes:
        if asset.url.startswith("data:"):
            return _decode_data_url(asset.url)

        if asset.url.startswith(("http://", "https://")):
            async with httpx.AsyncClient(
                timeout=httpx.Timeout(self.timeout_seconds, connect=10.0)
            ) as client:
                response = await client.get(asset.url)
            try:
                response.raise_for_status()
            except httpx.HTTPStatusError as exc:
                raise ProviderExecutionError(
                    f"failed to download image asset: {asset.url}"
                ) from exc
            return response.content

        raise ProviderExecutionError("asset url must be a public http(s) URL or a data URL")

    @staticmethod
    def _normalize_mask_size(
        *,
        mask_image: Image.Image,
        target_size: tuple[int, int],
    ) -> Image.Image:
        if mask_image.size == target_size:
            return mask_image
        return mask_image.resize(target_size, Image.Resampling.NEAREST)

    @staticmethod
    def _find_selected_bbox(mask_image: Image.Image) -> tuple[int, int, int, int] | None:
        thresholded_mask = mask_image.point(
            lambda pixel: 255 if pixel >= _MASK_SELECTION_THRESHOLD else 0
        )
        return thresholded_mask.getbbox()

    @staticmethod
    def _expand_crop_box(
        *,
        selection_box: tuple[int, int, int, int],
        image_size: tuple[int, int],
    ) -> tuple[int, int, int, int]:
        image_width, image_height = image_size
        left, top, right, bottom = selection_box
        selection_width = max(1, right - left)
        selection_height = max(1, bottom - top)
        padding = ceil(
            min(
                _MAX_CROP_PADDING_PX,
                max(
                    _MIN_CROP_PADDING_PX,
                    max(selection_width, selection_height) * _CROP_PADDING_RATIO,
                ),
            )
        )

        return (
            max(0, left - padding),
            max(0, top - padding),
            min(image_width, right + padding),
            min(image_height, bottom + padding),
        )

    @staticmethod
    def _image_to_data_asset(
        *,
        image: Image.Image,
        role: str,
        filename: str,
    ) -> ExecutionAsset:
        buffer = BytesIO()
        image.save(buffer, format="PNG")
        payload = buffer.getvalue()
        encoded = base64.b64encode(payload).decode("ascii")
        return ExecutionAsset(
            url=f"data:image/png;base64,{encoded}",
            role=cast(AssetRole, role),
            mime_type="image/png",
            filename=filename,
            width=image.width,
            height=image.height,
            size_bytes=len(payload),
        )

    @staticmethod
    def _build_cropped_filename(source_filename: str | None) -> str:
        if not source_filename:
            return "magic-eraser-crop.png"
        stem = source_filename.rsplit(".", 1)[0]
        return f"{stem}-crop.png"

    @staticmethod
    def _build_output_filename(source_filename: str | None, *, index: int) -> str:
        if not source_filename:
            return f"magic-eraser-result-{index + 1}.png"
        stem = source_filename.rsplit(".", 1)[0]
        return f"{stem}-magic-eraser-{index + 1}.png"


def _decode_data_url(value: str) -> bytes:
    if "," not in value:
        raise ProviderExecutionError("data URL is malformed")

    header, encoded = value.split(",", 1)
    if ";base64" in header:
        try:
            return base64.b64decode(encoded, validate=True)
        except binascii.Error as exc:
            raise ProviderExecutionError("data URL base64 payload is invalid") from exc
    return unquote_to_bytes(encoded)
