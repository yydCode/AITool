"""公开能力组服务。"""

from __future__ import annotations

from typing import Any

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.i18n import DEFAULT_LOCALE, Locale, translate_message
from app.repositories import CapabilityRepository, ProviderConfigRepository
from app.schemas.capability import CapabilityDetail, CapabilitySummary

_PUBLIC_CAPABILITY_DEFINITIONS: tuple[dict[str, Any], ...] = (
    {
        "slug": "generate",
        "name": "Generate",
        "description": (
            "Generate ecommerce marketing images, scene shots, "
            "and product creatives from prompts or references."
        ),
        "category": "image",
        "mode": "generate",
        "input_schema": {
            "type": "object",
            "required": ["prompt"],
            "properties": {
                "prompt": {"type": "string", "description": "Describe the target image."},
                "input_asset": {"type": "object", "description": "Optional primary reference image asset."},
                "reference_assets": {
                    "type": "array",
                    "description": "Additional reference images for composition or style guidance.",
                },
                "tool_options": {"type": "object", "description": "Output ratio, size, quality, and style presets."},
            },
        },
        "ui_schema": {
            "workspace_mode": "generate",
            "default_size": "1536x1024",
            "supports_mask": False,
            "supports_reference_images": True,
        },
        "default_model": "gpt-image-2-official",
        "is_active": True,
        "sort_order": 1,
    },
    {
        "slug": "edit",
        "name": "Edit",
        "description": "Edit the scene, style, framing, or subject surroundings while preserving the source image.",
        "category": "image",
        "mode": "edit",
        "input_schema": {
            "type": "object",
            "required": ["prompt", "input_asset"],
            "properties": {
                "prompt": {"type": "string", "description": "Describe the desired edit."},
                "input_asset": {"type": "object", "description": "Source image asset."},
                "reference_assets": {
                    "type": "array",
                    "description": "Optional extra references for lighting, style, or product context.",
                },
                "tool_options": {"type": "object", "description": "Output ratio, size, quality, and style presets."},
            },
        },
        "ui_schema": {
            "workspace_mode": "edit",
            "default_size": "1536x1024",
            "supports_mask": False,
            "supports_reference_images": True,
        },
        "default_model": "gpt-image-2-official",
        "is_active": True,
        "sort_order": 2,
    },
    {
        "slug": "repair",
        "name": "Repair",
        "description": (
            "Repair or remove local regions with mask-guided editing "
            "for cleanup, inpainting, and overlay removal."
        ),
        "category": "image",
        "mode": "repair",
        "input_schema": {
            "type": "object",
            "required": ["prompt", "input_asset", "mask_asset"],
            "properties": {
                "prompt": {"type": "string", "description": "Describe what the masked region should become."},
                "input_asset": {"type": "object", "description": "Source image asset."},
                "mask_asset": {"type": "object", "description": "Mask image defining the repair area."},
                "tool_options": {"type": "object", "description": "Output ratio, size, and repair presets."},
            },
        },
        "ui_schema": {
            "workspace_mode": "repair",
            "default_size": "1536x1024",
            "supports_mask": True,
            "supports_reference_images": False,
        },
        "default_model": "gpt-image-2-official",
        "is_active": True,
        "sort_order": 3,
    },
)

_PROVIDER_DEFINITION: dict[str, Any] = {
    "provider": "apimart",
    "display_name": "APIMart GPT Image 2",
    "default_model": "gpt-image-2-official",
    "status": "active",
    "timeout_seconds": 180,
    "retry_policy": {"max_attempts": 1, "backoff_seconds": 2},
    "cost_guardrail": {"max_cost_per_job": 5.0, "currency": "USD"},
}


class CapabilityService:
    """负责公开能力目录与基础运行配置初始化。"""

    def __init__(self, session: AsyncSession, *, locale: Locale = DEFAULT_LOCALE) -> None:
        self.session = session
        self.locale = locale
        self.capability_repo = CapabilityRepository(session)
        self.provider_config_repo = ProviderConfigRepository(session)

    async def ensure_bootstrap_capabilities(self) -> None:
        for definition in _PUBLIC_CAPABILITY_DEFINITIONS:
            await self.capability_repo.get_or_create(**definition)

        await self.provider_config_repo.get_or_create(**_PROVIDER_DEFINITION)
        await self.session.commit()

    async def list_public_capabilities(self) -> list[CapabilitySummary]:
        rows = await self.capability_repo.list_public()
        return [
            CapabilitySummary(
                slug=row.slug,
                name=row.name,
                description=row.description,
                category=row.category,
                mode=row.mode,
                is_active=row.is_active,
                sort_order=row.sort_order,
            )
            for row in rows
        ]

    async def get_public_capability_detail(self, slug: str) -> CapabilityDetail:
        row = await self.capability_repo.get_by_slug(slug)
        if row is None or not row.is_active:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=translate_message("capability_not_found", locale=self.locale),
            )

        return CapabilityDetail(
            slug=row.slug,
            name=row.name,
            description=row.description,
            category=row.category,
            mode=row.mode,
            is_active=row.is_active,
            sort_order=row.sort_order,
            input_schema=row.input_schema,
            ui_schema=row.ui_schema,
            default_model=row.default_model,
        )
