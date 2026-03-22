"""字节官方图片 API 烟雾测试脚本."""

from __future__ import annotations

import argparse
import asyncio
import base64
import json
import mimetypes
import sys
from pathlib import Path

_BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(_BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(_BACKEND_ROOT))

from app.services.providers import ByteDanceImageProvider, ExecutionAsset, ImageExecutionRequest
from app.services.providers.models import ProviderExecutionError, ProviderNotConfiguredError

_DEFAULT_MODEL = "doubao-seedream-4-0-250828"
_DEFAULT_PROMPTS = {
    "magic-eraser": "移除画面中的多余物体, 并自然补全原有背景.",
    "change-background": "将背景替换成明亮, 高级, 适合电商主图的影棚场景.",
    "watermark-remover": "移除图片中的水印或 Logo, 并自然恢复被遮挡区域.",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="调用字节官方图片模型 API 做一次烟雾测试.")
    parser.add_argument(
        "--tool-slug",
        choices=sorted(_DEFAULT_PROMPTS),
        default="magic-eraser",
        help="要模拟的工具类型.",
    )
    parser.add_argument("--prompt", help="覆盖默认提示词.")
    parser.add_argument("--model", default=_DEFAULT_MODEL, help="字节官方模型 ID.")
    parser.add_argument("--image-url", help="可公开访问的图片 URL.")
    parser.add_argument("--image-file", help="本地图片路径, 会自动转成 data URL.")
    parser.add_argument("--size", default="1024x1024", help="输出尺寸, 例如 1024x1024.")
    return parser.parse_args()


def build_input_asset(args: argparse.Namespace) -> ExecutionAsset:
    if args.image_url:
        return ExecutionAsset(url=args.image_url, role="input")

    if args.image_file:
        path = Path(args.image_file).expanduser().resolve()
        payload = path.read_bytes()
        mime_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        encoded = base64.b64encode(payload).decode("utf-8")
        return ExecutionAsset(
            url=f"data:{mime_type};base64,{encoded}",
            role="input",
            filename=path.name,
            mime_type=mime_type,
            size_bytes=len(payload),
        )

    raise SystemExit("请提供 --image-url 或 --image-file.")


async def run_smoke_test(args: argparse.Namespace) -> None:
    provider = ByteDanceImageProvider()
    asset = build_input_asset(args)
    prompt = args.prompt or _DEFAULT_PROMPTS[args.tool_slug]

    result = await provider.execute(
        request=ImageExecutionRequest(
            tool_slug=args.tool_slug,
            prompt=prompt,
            negative_prompt=None,
            input_asset=asset,
            tool_options={"size": args.size},
        ),
        provider_model=args.model,
        routing_mode="primary",
    )

    print(
        json.dumps(
            {
                "provider": result.provider,
                "provider_model": result.provider_model,
                "routing_mode": result.routing_mode,
                "image_count": result.image_count,
                "resolution": result.resolution,
                "cost": result.cost,
                "output_assets": [
                    {
                        "url": asset.url,
                        "width": asset.width,
                        "height": asset.height,
                    }
                    for asset in result.output_assets
                ],
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    try:
        asyncio.run(run_smoke_test(parse_args()))
    except ProviderNotConfiguredError as exc:
        print(
            "字节官方图片 API 尚未配置完成. "
            "请先在 .env 或当前 shell 中设置 BYTEDANCE_IMAGE_API_KEY.",
            file=sys.stderr,
        )
        print(str(exc), file=sys.stderr)
        raise SystemExit(2) from exc
    except ProviderExecutionError as exc:
        print("字节官方图片 API 调用失败.", file=sys.stderr)
        print(str(exc), file=sys.stderr)
        raise SystemExit(3) from exc
