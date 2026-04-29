"""公开能力任务执行服务。"""

from __future__ import annotations

import asyncio
import time
from collections.abc import AsyncGenerator
from datetime import UTC, datetime
from typing import Any, cast

import structlog
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.i18n import DEFAULT_LOCALE, Locale, translate_message
from app.models import User
from app.repositories import (
    BillingRepository,
    CapabilityRepository,
    JobRepository,
    ProviderConfigRepository,
    UserRepository,
)
from app.schemas.common import SSEAsset, SSEProviderTrace, SSEUsage
from app.schemas.job import (
    JobCreateRequest,
    JobCreateResponse,
    JobDetailResponse,
    JobExecuteInput,
    SSEJobDoneEvent,
    SSEJobErrorEvent,
    SSEJobProgressEvent,
    SSEJobStartEvent,
)
from app.schemas.tool import ToolAssetInput
from app.services.job_queue import get_job_queue
from app.services.providers import (
    ApimartGptImageProvider,
    ExecutionAsset,
    ImageExecutionRequest,
    ProviderExecutionError,
    ProviderNotConfiguredError,
)
from app.services.sse import encode_sse_event

logger = structlog.get_logger()


class JobService:
    """围绕 capability 建模的统一图片任务编排。"""

    def __init__(self, session: AsyncSession, *, locale: Locale = DEFAULT_LOCALE) -> None:
        self.session = session
        self.locale = locale
        self.capability_repo = CapabilityRepository(session)
        self.provider_config_repo = ProviderConfigRepository(session)
        self.job_repo = JobRepository(session)
        self.user_repo = UserRepository(session)
        self.billing_repo = BillingRepository(session)
        self.apimart_provider = ApimartGptImageProvider()
        self.job_queue = get_job_queue()

    async def create_job(
        self,
        *,
        user: User,
        payload: JobCreateRequest,
        request_id: str,
    ) -> JobCreateResponse:
        capability = await self._get_capability_or_404(payload.capability_slug)
        normalized_params = self._normalize_capability_input(capability_slug=capability.slug, data=payload.input)
        provider_config = await self._get_active_provider_config()
        provider_model = payload.model or provider_config.default_model or capability.default_model

        row = await self.job_repo.create(
            user_id=user.id,
            capability_id=capability.id,
            provider=provider_config.provider,
            provider_model=provider_model,
            request_payload=cast(dict[str, object], payload.model_dump(mode="python")),
            normalized_params=normalized_params,
            request_id=request_id,
            status="queued",
        )
        await self.session.commit()
        await self.job_queue.enqueue(row.id)

        return JobCreateResponse(
            id=row.id,
            capability_slug=capability.slug,
            status=row.status,
            request_id=row.request_id,
        )

    async def get_job_detail(self, *, user: User, job_id: str) -> JobDetailResponse:
        row = await self._get_owned_job_or_404(user=user, job_id=job_id)
        return self._to_job_detail_response(row)

    async def stream_job_events(
        self,
        *,
        user: User,
        job_id: str,
    ) -> AsyncGenerator[str, None]:
        row = await self._get_owned_job_or_404(user=user, job_id=job_id)
        capability_slug = row.capability.slug

        if row.status == "done":
            yield encode_sse_event("done", self._build_done_event(row).model_dump())
            return

        if row.status == "error":
            yield encode_sse_event("error", self._build_error_event(row).model_dump())
            return

        yield encode_sse_event(
            "start",
            SSEJobStartEvent(
                job_id=row.id,
                capability_slug=capability_slug,
                request_id=row.request_id,
                model=row.provider_model,
                started_at=row.created_at.astimezone(UTC).isoformat(),
            ).model_dump(),
        )
        yield encode_sse_event(
            "progress",
            SSEJobProgressEvent(
                job_id=row.id,
                capability_slug=capability_slug,
                request_id=row.request_id,
                status=row.status,
                provider_task_id=row.provider_task_id,
            ).model_dump(),
        )

        last_status = row.status
        deadline = time.monotonic() + settings.JOB_SSE_STREAM_TIMEOUT_SECONDS
        while time.monotonic() < deadline:
            await asyncio.sleep(settings.JOB_SSE_POLL_INTERVAL_SECONDS)
            row = await self._get_owned_job_or_404(user=user, job_id=job_id)

            if row.status == "done":
                yield encode_sse_event("done", self._build_done_event(row).model_dump())
                return

            if row.status == "error":
                yield encode_sse_event("error", self._build_error_event(row).model_dump())
                return

            if row.status != last_status:
                yield encode_sse_event(
                    "progress",
                    SSEJobProgressEvent(
                        job_id=row.id,
                        capability_slug=capability_slug,
                        request_id=row.request_id,
                        status=row.status,
                        provider_task_id=row.provider_task_id,
                    ).model_dump(),
                )
                last_status = row.status

    async def execute_job(self, *, job_id: str) -> None:
        row = await self.job_repo.get_by_id(job_id)
        if row is None or row.status != "queued":
            return

        capability_slug = row.capability.slug
        user = row.user
        if user.credits < settings.MIN_EXECUTION_CREDITS:
            await self.job_repo.mark_failed(
                row,
                error_code="INSUFFICIENT_CREDITS",
                error_message=translate_message(
                    "insufficient_credits",
                    locale=self.locale,
                    required_credits=settings.MIN_EXECUTION_CREDITS,
                ),
                completed_at=datetime.now(tz=UTC),
            )
            await self.session.commit()
            return

        try:
            provider_request = self._build_provider_request(
                capability_slug=capability_slug,
                normalized_params=row.normalized_params,
            )
            submitted_task = await self.apimart_provider.submit(
                request=provider_request,
                provider_model=row.provider_model,
            )
        except (ProviderExecutionError, ProviderNotConfiguredError) as exc:
            await self.job_repo.mark_failed(
                row,
                error_code="IMAGE_PROVIDER_FAILED",
                error_message=self._provider_error_message(),
                completed_at=datetime.now(tz=UTC),
            )
            await self.session.commit()
            logger.error(
                "job_submission_failed",
                request_id=row.request_id,
                job_id=row.id,
                capability_slug=capability_slug,
                provider=row.provider,
                error=str(exc),
            )
            return

        await self.job_repo.mark_running(row, provider_task_id=submitted_task.provider_task_id)
        await self.session.commit()

        start_perf = time.perf_counter()
        deadline = time.monotonic() + settings.APIMART_POLL_TIMEOUT_SECONDS
        while time.monotonic() < deadline:
            try:
                polled_task = await self.apimart_provider.poll(provider_task_id=cast(str, row.provider_task_id))
            except (ProviderExecutionError, ProviderNotConfiguredError) as exc:
                await self.job_repo.mark_failed(
                    row,
                    error_code="IMAGE_PROVIDER_FAILED",
                    error_message=self._provider_error_message(),
                    completed_at=datetime.now(tz=UTC),
                )
                await self.session.commit()
                logger.error(
                    "job_poll_failed",
                    request_id=row.request_id,
                    job_id=row.id,
                    capability_slug=capability_slug,
                    provider=row.provider,
                    provider_task_id=row.provider_task_id,
                    error=str(exc),
                )
                return

            if polled_task.status == "done":
                latency_ms = int((time.perf_counter() - start_perf) * 1000)
                await self.job_repo.replace_outputs(
                    row,
                    outputs=[
                        {
                            "asset_url": asset.url,
                            "role": asset.role,
                            "mime_type": asset.mime_type,
                            "filename": asset.filename,
                            "width": asset.width,
                            "height": asset.height,
                            "size_bytes": asset.size_bytes,
                        }
                        for asset in polled_task.output_assets
                    ],
                )
                await self._deduct_credits_with_ledger(
                    user=user,
                    request_id=row.request_id,
                    capability_slug=capability_slug,
                )
                await self.job_repo.mark_done(
                    row,
                    latency_ms=latency_ms,
                    cost=polled_task.cost,
                    completed_at=datetime.now(tz=UTC),
                )
                await self.session.commit()
                logger.info(
                    "job_execution_done",
                    request_id=row.request_id,
                    job_id=row.id,
                    capability_slug=capability_slug,
                    provider=row.provider,
                    provider_task_id=row.provider_task_id,
                    status="done",
                    latency_ms=latency_ms,
                    cost=polled_task.cost,
                )
                return

            await asyncio.sleep(settings.APIMART_POLL_INTERVAL_SECONDS)

        await self.job_repo.mark_failed(
            row,
            error_code="IMAGE_PROVIDER_TIMEOUT",
            error_message=self._provider_error_message(),
            completed_at=datetime.now(tz=UTC),
        )
        await self.session.commit()

    async def _get_capability_or_404(self, slug: str) -> Any:
        row = await self.capability_repo.get_by_slug(slug)
        if row is None or not row.is_active:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=translate_message("capability_not_found", locale=self.locale),
            )
        return row

    async def _get_active_provider_config(self) -> Any:
        row = await self.provider_config_repo.get_by_provider("apimart")
        if row is None or row.status != "active":
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=self._provider_error_message(),
            )
        return row

    async def _get_owned_job_or_404(self, *, user: User, job_id: str) -> Any:
        row = await self.job_repo.get_by_id(job_id)
        if row is None or row.user_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=translate_message("job_not_found", locale=self.locale),
            )
        return row

    def _normalize_capability_input(
        self,
        *,
        capability_slug: str,
        data: JobExecuteInput,
    ) -> dict[str, object]:
        prompt = data.prompt.strip() if isinstance(data.prompt, str) else ""
        if not prompt:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=translate_message("prompt_required_for_capabilities", locale=self.locale),
            )

        if capability_slug in {"edit", "repair"} and data.input_asset is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=translate_message("input_asset_required_for_image_tools", locale=self.locale),
            )

        if capability_slug == "repair" and data.mask_asset is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=translate_message("mask_asset_required_for_repair", locale=self.locale),
            )

        size = self._normalize_size(data.tool_options.get("size"))
        quality = self._normalize_quality(data.tool_options.get("quality"))

        reference_assets = [asset.model_dump(mode="python") for asset in data.reference_assets]
        normalized: dict[str, object] = {
            "prompt": prompt,
            "negative_prompt": data.negative_prompt,
            "input_asset": data.input_asset.model_dump(mode="python") if data.input_asset is not None else None,
            "mask_asset": data.mask_asset.model_dump(mode="python") if data.mask_asset is not None else None,
            "reference_assets": reference_assets,
            "tool_options": {
                **data.tool_options,
                "size": size,
                "quality": quality,
            },
        }
        return normalized

    def _build_provider_request(
        self,
        *,
        capability_slug: str,
        normalized_params: dict[str, object],
    ) -> ImageExecutionRequest:
        input_asset_payload = normalized_params.get("input_asset")
        reference_assets_payload = normalized_params.get("reference_assets")
        reference_assets = reference_assets_payload if isinstance(reference_assets_payload, list) else []

        primary_input_asset = self._tool_asset_from_payload(input_asset_payload)
        if primary_input_asset is None and reference_assets:
            first_reference = reference_assets[0]
            primary_input_asset = self._tool_asset_from_payload(first_reference)
            reference_assets = reference_assets[1:]

        mask_asset = self._tool_asset_from_payload(normalized_params.get("mask_asset"))
        tool_options_payload = normalized_params.get("tool_options")
        tool_options = dict(tool_options_payload) if isinstance(tool_options_payload, dict) else {}
        if reference_assets:
            tool_options["reference_assets"] = reference_assets
        tool_options["capability_slug"] = capability_slug
        execution_input_asset = (
            self._to_execution_asset(primary_input_asset, role="input")
            if primary_input_asset is not None
            else ExecutionAsset(url="", role="input")
        )

        return ImageExecutionRequest(
            tool_slug=capability_slug,
            prompt=cast(str | None, normalized_params.get("prompt")),
            negative_prompt=cast(str | None, normalized_params.get("negative_prompt")),
            input_asset=execution_input_asset,
            mask_asset=self._to_execution_asset(mask_asset, role="mask") if mask_asset is not None else None,
            tool_options=tool_options,
        )

    async def _deduct_credits_with_ledger(
        self,
        *,
        user: User,
        request_id: str,
        capability_slug: str,
    ) -> None:
        idempotency_key = f"usage:deduct:{request_id}"
        existing = await self.billing_repo.get_credit_ledger_by_idempotency_key(idempotency_key)
        if existing is not None:
            return

        balance_after = max(user.credits - settings.MIN_EXECUTION_CREDITS, 0)
        await self.user_repo.update_credits(user, balance_after)
        await self.billing_repo.create_credit_ledger(
            user_id=user.id,
            delta=-settings.MIN_EXECUTION_CREDITS,
            balance_after=balance_after,
            reason="capability_execution",
            source_type="job_execute",
            source_ref=request_id,
            idempotency_key=idempotency_key,
            memo=f"capability_slug={capability_slug}",
        )

    def _build_done_event(self, row: Any) -> SSEJobDoneEvent:
        usage = SSEUsage(
            input_tokens=0,
            output_tokens=0,
            image_count=max(len(row.outputs), 1),
            resolution=self._resolve_resolution(row.outputs),
            cost=float(row.cost),
        )
        return SSEJobDoneEvent(
            job_id=row.id,
            capability_slug=row.capability.slug,
            usage=usage,
            latency_ms=max(row.latency_ms or 0, 0),
            status="success",
            output_assets=[
                SSEAsset(
                    url=output.asset_url,
                    role=cast(Any, output.role),
                    mime_type=output.mime_type,
                    filename=output.filename,
                    width=output.width,
                    height=output.height,
                    size_bytes=output.size_bytes,
                )
                for output in row.outputs
            ],
            provider_trace=SSEProviderTrace(
                provider="apimart",
                provider_model=row.provider_model,
                routing_mode="primary",
            ),
        )

    def _build_error_event(self, row: Any) -> SSEJobErrorEvent:
        return SSEJobErrorEvent(
            job_id=row.id,
            capability_slug=row.capability.slug,
            code=row.error_code or "JOB_EXECUTION_FAILED",
            message=row.error_message or translate_message("execution_failed", locale=self.locale),
            request_id=row.request_id,
        )

    def _to_job_detail_response(self, row: Any) -> JobDetailResponse:
        return JobDetailResponse(
            id=row.id,
            capability_slug=row.capability.slug,
            status=row.status,
            provider=row.provider,
            provider_model=row.provider_model,
            request_id=row.request_id,
            created_at=row.created_at.astimezone(UTC).isoformat(),
            completed_at=row.completed_at.astimezone(UTC).isoformat() if row.completed_at is not None else None,
            latency_ms=row.latency_ms,
            cost=float(row.cost),
            error_code=row.error_code,
            error_message=row.error_message,
            output_assets=[
                SSEAsset(
                    url=output.asset_url,
                    role=cast(Any, output.role),
                    mime_type=output.mime_type,
                    filename=output.filename,
                    width=output.width,
                    height=output.height,
                    size_bytes=output.size_bytes,
                )
                for output in row.outputs
            ],
        )

    def _provider_error_message(self) -> str:
        return translate_message("image_provider_failed", locale=self.locale)

    @staticmethod
    def _normalize_size(value: object) -> str:
        if isinstance(value, str) and value:
            return value
        return "1536x1024"

    @staticmethod
    def _normalize_quality(value: object) -> str:
        if isinstance(value, str) and value in {"draft", "standard", "high"}:
            return value
        return "high"

    @staticmethod
    def _resolve_resolution(outputs: list[Any]) -> str | None:
        for output in outputs:
            if output.width and output.height:
                return f"{output.width}x{output.height}"
        return None

    @staticmethod
    def _tool_asset_from_payload(payload: object) -> ToolAssetInput | None:
        if not isinstance(payload, dict):
            return None
        url = payload.get("url")
        if not isinstance(url, str) or not url:
            return None
        return ToolAssetInput(
            url=url,
            mime_type=payload.get("mime_type") if isinstance(payload.get("mime_type"), str) else None,
            filename=payload.get("filename") if isinstance(payload.get("filename"), str) else None,
            width=payload.get("width") if isinstance(payload.get("width"), int) else None,
            height=payload.get("height") if isinstance(payload.get("height"), int) else None,
            size_bytes=payload.get("size_bytes") if isinstance(payload.get("size_bytes"), int) else None,
        )

    @staticmethod
    def _to_execution_asset(asset: ToolAssetInput, *, role: str) -> ExecutionAsset:
        return ExecutionAsset(
            url=asset.url,
            role=cast(Any, role),
            mime_type=asset.mime_type,
            filename=asset.filename,
            width=asset.width,
            height=asset.height,
            size_bytes=asset.size_bytes,
        )
