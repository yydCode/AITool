"""临时公开图片资源优化器。

这个模块专门负责把“前端本地上传后生成的 data URL”压缩成更适合
第三方模型服务回拉下载的图片文件, 目标不是做用户可见的最终导出,
而是尽量降低以下两类线上风险:

1. 香港测试机到字节侧下载链路带宽波动较大时, 大图容易在回拉阶段超时。
2. 浏览器上传的 PNG / JPEG 原图经 base64 包装后体积偏大, 直接落盘公开会
   增加模型供应商下载失败概率。

因此这里选择“以供应商拉取成功率优先”的策略:
- 对不透明图片优先转成 JPEG, 并按档位逐步降低质量/尺寸。
- 对带透明通道的图片保留 PNG, 避免把透明信息错误压平。
- 如果图片本身已经足够小, 直接保留原始 payload, 不做额外损伤。
"""

from __future__ import annotations

from dataclasses import dataclass
from io import BytesIO
from typing import Literal, cast

from PIL import Image, ImageOps, UnidentifiedImageError

PublicAssetOptimizationProfile = Literal["balanced", "aggressive"]

_BALANCED_TARGET_MAX_BYTES = 120 * 1024
_AGGRESSIVE_TARGET_MAX_BYTES = 80 * 1024
_MIN_LONG_EDGE = 384
_MAX_LONG_EDGE_CANDIDATES = (1600, 1280, 1152, 1024, 896, 768, 640, 512, 448, 384)
_JPEG_QUALITY_CANDIDATES = (82, 76, 70, 64, 58, 52, 46)


@dataclass(slots=True, frozen=True)
class OptimizedPublicAssetImage:
    """记录公开临时图像优化后的 payload 与 mime 类型。"""

    payload: bytes
    mime_type: str


def optimize_public_asset_image(
    *,
    payload: bytes,
    mime_type: str,
    profile: PublicAssetOptimizationProfile,
) -> OptimizedPublicAssetImage | None:
    """按公开回拉链路的约束压缩图片。

    返回 `None` 代表当前 payload 不适合或无需图片级优化,
    调用方应继续使用原始字节内容。
    """
    if not mime_type.startswith("image/"):
        return None

    image = _open_image(payload)
    if image is None:
        return None

    normalized = ImageOps.exif_transpose(image)
    target_max_bytes = _target_max_bytes_for_profile(profile)
    if len(payload) <= target_max_bytes:
        return OptimizedPublicAssetImage(payload=payload, mime_type=mime_type)

    if _image_requires_alpha(normalized):
        optimized_png = _optimize_png_image(image=normalized, target_max_bytes=target_max_bytes)
        return OptimizedPublicAssetImage(payload=optimized_png, mime_type="image/png")

    optimized_jpeg = _optimize_opaque_image(image=normalized, target_max_bytes=target_max_bytes)
    return OptimizedPublicAssetImage(payload=optimized_jpeg, mime_type="image/jpeg")


def _open_image(payload: bytes) -> Image.Image | None:
    try:
        with Image.open(BytesIO(payload)) as image:
            return image.copy()
    except UnidentifiedImageError:
        return None
    except OSError:
        return None


def _target_max_bytes_for_profile(profile: PublicAssetOptimizationProfile) -> int:
    if profile == "aggressive":
        return _AGGRESSIVE_TARGET_MAX_BYTES
    return _BALANCED_TARGET_MAX_BYTES


def _optimize_opaque_image(*, image: Image.Image, target_max_bytes: int) -> bytes:
    """针对普通照片类输入生成更小的 JPEG。

    这里按“质量 -> 尺寸”双层退让:
    - 先在当前尺寸尝试一组 JPEG 质量。
    - 如果还超限, 再逐步降低长边尺寸并重复尝试。
    - 即使无法完全压到目标阈值, 也返回当前搜索到的最小候选,
      保证调用链至少朝“更容易被外部服务下载”这个方向收敛。
    """
    rgb_image = image.convert("RGB")
    best_payload: bytes | None = None

    for long_edge in _long_edge_candidates(rgb_image.size):
        candidate_image = _resize_for_long_edge(image=rgb_image, target_long_edge=long_edge)
        for quality in _JPEG_QUALITY_CANDIDATES:
            encoded = _encode_jpeg(candidate_image, quality=quality)
            if best_payload is None or len(encoded) < len(best_payload):
                best_payload = encoded
            if len(encoded) <= target_max_bytes:
                return encoded

    return best_payload or _encode_jpeg(rgb_image, quality=_JPEG_QUALITY_CANDIDATES[-1])


def _optimize_png_image(*, image: Image.Image, target_max_bytes: int) -> bytes:
    """尽量在保留透明通道的前提下压缩 PNG。

    带透明区域的输入如果错误转成 JPEG, 容易让主体边缘、透明玻璃、
    软阴影等语义被提前污染, 所以这里只做尺寸级收缩与 PNG 优化保存。
    """
    rgba_image = image.convert("RGBA")
    best_payload: bytes | None = None

    for long_edge in _long_edge_candidates(rgba_image.size):
        candidate_image = _resize_for_long_edge(image=rgba_image, target_long_edge=long_edge)
        encoded = _encode_png(candidate_image)
        if best_payload is None or len(encoded) < len(best_payload):
            best_payload = encoded
        if len(encoded) <= target_max_bytes:
            return encoded

    return best_payload or _encode_png(rgba_image)


def _long_edge_candidates(size: tuple[int, int]) -> tuple[int, ...]:
    image_width, image_height = size
    current_long_edge = max(image_width, image_height)
    if current_long_edge <= _MIN_LONG_EDGE:
        return (current_long_edge,)

    candidates: list[int] = []
    initial_candidate = max(_MIN_LONG_EDGE, min(current_long_edge, _MAX_LONG_EDGE_CANDIDATES[0]))
    candidates.append(initial_candidate)
    for candidate in _MAX_LONG_EDGE_CANDIDATES:
        if candidate >= current_long_edge:
            continue
        if candidate not in candidates:
            candidates.append(candidate)
    return tuple(candidates)


def _resize_for_long_edge(*, image: Image.Image, target_long_edge: int) -> Image.Image:
    image_width, image_height = image.size
    current_long_edge = max(image_width, image_height)
    if current_long_edge <= target_long_edge:
        return image

    scale = target_long_edge / current_long_edge
    resized_width = max(1, round(image_width * scale))
    resized_height = max(1, round(image_height * scale))
    return image.resize((resized_width, resized_height), Image.Resampling.LANCZOS)


def _encode_jpeg(image: Image.Image, *, quality: int) -> bytes:
    buffer = BytesIO()
    image.save(
        buffer,
        format="JPEG",
        quality=quality,
        optimize=True,
        progressive=False,
    )
    return buffer.getvalue()


def _encode_png(image: Image.Image) -> bytes:
    buffer = BytesIO()
    image.save(
        buffer,
        format="PNG",
        optimize=True,
        compress_level=9,
    )
    return buffer.getvalue()


def _image_requires_alpha(image: Image.Image) -> bool:
    if image.mode not in {"RGBA", "LA"}:
        return False

    alpha_channel = image.getchannel("A")
    alpha_min, alpha_max = cast(tuple[int, int], alpha_channel.getextrema())
    return alpha_min < 255 or alpha_max < 255
