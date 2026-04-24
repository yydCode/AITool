"""Backoffice 统一后台 BFF 路由。"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_admin_user
from app.core.database import get_db_session
from app.models import AdminUser
from app.schemas.backoffice import (
    BackofficeAccessListResponse,
    BackofficeAuditListResponse,
    BackofficeBillingAnalyticsResponse,
    BackofficeComplianceRequest,
    BackofficeComplianceResponse,
    BackofficeContentDetailResponse,
    BackofficeContentListResponse,
    BackofficeContentMutationRequest,
    BackofficeOpsConfigDTO,
    BackofficeOpsConfigMutationRequest,
    BackofficeOpsConfigResponse,
    BackofficeOverviewResponse,
    BackofficeProductDetailResponse,
    BackofficeProductListResponse,
    BackofficeProductPatchRequest,
    BackofficeProductReorderRequest,
    BackofficePublishResultDTO,
    BackofficePublishResultResponse,
    BackofficeRoleAssignmentResponse,
    BackofficeRoleAssignmentUpdateRequest,
    BackofficeRuntimeConfigDetailResponse,
    BackofficeRuntimeConfigListResponse,
    BackofficeRuntimeConfigRollbackRequest,
    BackofficeRuntimeConfigSaveRequest,
    BackofficeRuntimeConfigVersionListResponse,
    BackofficeSeoBootstrapRequest,
    BackofficeSeoEntityDetailResponse,
    BackofficeSeoEntityListResponse,
    BackofficeSeoPublishRequest,
    BackofficeSeoRollbackRequest,
    BackofficeSeoSaveRequest,
    BackofficeSeoValidateRequest,
    BackofficeSeoValidateResponse,
    BackofficeSeoVersionListResponse,
    BackofficeVersionListResponse,
)
from app.services.backoffice_service import BackofficeService

router = APIRouter(prefix="/api/v1/backoffice", tags=["backoffice"])


def _resolve_request_id(request: Request) -> str:
    return str(getattr(request.state, "request_id", "missing-request-id"))


def _resolve_operator(user: AdminUser) -> str:
    return f"{user.id}:{user.email}"


@router.get("/overview", response_model=BackofficeOverviewResponse)
async def get_backoffice_overview(
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeOverviewResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.get_overview()
    return BackofficeOverviewResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.get("/content/{collection}", response_model=BackofficeContentListResponse)
async def list_content_docs(
    collection: str,
    request: Request,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeContentListResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.list_content_docs(collection=collection, page=page, page_size=page_size)
    return BackofficeContentListResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.get("/content/{collection}/{doc_id}", response_model=BackofficeContentDetailResponse)
async def get_content_doc(
    collection: str,
    doc_id: str,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeContentDetailResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.get_content_doc(collection=collection, doc_id=doc_id)
    return BackofficeContentDetailResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.post("/content/{collection}/draft", response_model=BackofficeContentDetailResponse)
async def create_content_draft(
    collection: str,
    payload: BackofficeContentMutationRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeContentDetailResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data, audit_ref = await service.save_content_draft(collection=collection, doc_id=None, data=payload.data)
    return BackofficeContentDetailResponse(
        data=data,
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.patch("/content/{collection}/{doc_id}/draft", response_model=BackofficeContentDetailResponse)
async def update_content_draft(
    collection: str,
    doc_id: str,
    payload: BackofficeContentMutationRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeContentDetailResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data, audit_ref = await service.save_content_draft(collection=collection, doc_id=doc_id, data=payload.data)
    return BackofficeContentDetailResponse(
        data=data,
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.post("/content/{collection}/{doc_id}/publish", response_model=BackofficePublishResultResponse)
async def publish_content_doc(
    collection: str,
    doc_id: str,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficePublishResultResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data, audit_ref = await service.publish_content(collection=collection, doc_id=doc_id)
    return BackofficePublishResultResponse(
        data=BackofficePublishResultDTO(
            id=data.id,
            collection=data.collection,
            operation="publish",
            status=str(data.data.get("_status", "published")),
        ),
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.post("/content/{collection}/{doc_id}/rollback", response_model=BackofficePublishResultResponse)
async def rollback_content_doc(
    collection: str,
    doc_id: str,
    payload: BackofficeContentMutationRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficePublishResultResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data, audit_ref = await service.rollback_content(collection=collection, doc_id=doc_id, data=payload.data)
    return BackofficePublishResultResponse(
        data=BackofficePublishResultDTO(
            id=data.id,
            collection=data.collection,
            operation="rollback",
            status=str(data.data.get("_status", "draft")),
        ),
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.get("/content/{collection}/{doc_id}/versions", response_model=BackofficeVersionListResponse)
async def list_content_versions(
    collection: str,
    doc_id: str,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeVersionListResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.list_content_versions(collection=collection, doc_id=doc_id)
    return BackofficeVersionListResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.get("/seo/entities", response_model=BackofficeSeoEntityListResponse)
async def list_seo_entities(
    request: Request,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    entity_type: str | None = Query(None),
    locale: str | None = Query(None),
    status: str | None = Query(None),
    keyword: str | None = Query(None),
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeSeoEntityListResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.list_seo_entries(
        page=page,
        page_size=page_size,
        entity_type=entity_type,
        locale=locale,
        status=status,
        keyword=keyword,
    )
    return BackofficeSeoEntityListResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.get("/seo/entities/{entity_type}/{entity_id}", response_model=BackofficeSeoEntityDetailResponse)
async def get_seo_entity(
    entity_type: str,
    entity_id: str,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeSeoEntityDetailResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.get_seo_entity(entity_type=entity_type, entity_id=entity_id)
    return BackofficeSeoEntityDetailResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.put("/seo/entities/{entity_type}/{entity_id}", response_model=BackofficeSeoEntityDetailResponse)
async def save_seo_entity(
    entity_type: str,
    entity_id: str,
    payload: BackofficeSeoSaveRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeSeoEntityDetailResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    _, audit_ref = await service.save_seo_entity(entity_type=entity_type, entity_id=entity_id, payload=payload)
    data = await service.get_seo_entity(entity_type=entity_type, entity_id=entity_id)
    return BackofficeSeoEntityDetailResponse(
        data=data,
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.post("/seo/entities/{entity_type}/{entity_id}/publish", response_model=BackofficePublishResultResponse)
async def publish_seo_entity(
    entity_type: str,
    entity_id: str,
    payload: BackofficeSeoPublishRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficePublishResultResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    published_count, audit_ref = await service.publish_seo_entity(
        entity_type=entity_type,
        entity_id=entity_id,
        payload=payload,
    )
    return BackofficePublishResultResponse(
        data=BackofficePublishResultDTO(
            id=f"{entity_type}:{entity_id}",
            collection="seo_entries",
            operation="publish",
            status=f"published:{published_count}",
        ),
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.get("/seo/entities/{entity_type}/{entity_id}/versions", response_model=BackofficeSeoVersionListResponse)
async def list_seo_versions(
    entity_type: str,
    entity_id: str,
    request: Request,
    locale: str | None = Query(None),
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeSeoVersionListResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.list_seo_versions(entity_type=entity_type, entity_id=entity_id, locale=locale)
    return BackofficeSeoVersionListResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.post("/seo/entities/{entity_type}/{entity_id}/rollback", response_model=BackofficeSeoEntityDetailResponse)
async def rollback_seo_entity(
    entity_type: str,
    entity_id: str,
    payload: BackofficeSeoRollbackRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeSeoEntityDetailResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    _, audit_ref = await service.rollback_seo_entity(entity_type=entity_type, entity_id=entity_id, payload=payload)
    data = await service.get_seo_entity(entity_type=entity_type, entity_id=entity_id)
    return BackofficeSeoEntityDetailResponse(
        data=data,
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.post("/seo/validate", response_model=BackofficeSeoValidateResponse)
async def validate_seo(
    payload: BackofficeSeoValidateRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeSeoValidateResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.validate_seo_payload(payload=payload)
    return BackofficeSeoValidateResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.post("/seo/bootstrap", response_model=BackofficePublishResultResponse)
async def bootstrap_seo_entries(
    payload: BackofficeSeoBootstrapRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficePublishResultResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    created_count, updated_count, skipped_count, audit_ref = await service.bootstrap_seo_entries(
        overwrite=payload.overwrite
    )
    return BackofficePublishResultResponse(
        data=BackofficePublishResultDTO(
            id="seo_entries",
            collection="seo_entries",
            operation="bootstrap",
            status=f"created:{created_count};updated:{updated_count};skipped:{skipped_count}",
        ),
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.get("/products", response_model=BackofficeProductListResponse)
async def list_products(
    request: Request,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: str | None = Query(None),
    keyword: str | None = Query(None),
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeProductListResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.list_product_catalogs(page=page, page_size=page_size, status=status, keyword=keyword)
    return BackofficeProductListResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.post("/products/reorder", response_model=BackofficePublishResultResponse)
async def reorder_products(
    payload: BackofficeProductReorderRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficePublishResultResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    updated_count, audit_ref = await service.reorder_product_catalogs(items=payload.items)
    return BackofficePublishResultResponse(
        data=BackofficePublishResultDTO(
            id="products",
            collection="product_catalogs",
            operation="reorder",
            status=f"updated:{updated_count}",
        ),
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.get("/products/{tool_slug}", response_model=BackofficeProductDetailResponse)
async def get_product(
    tool_slug: str,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeProductDetailResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.get_product_catalog(tool_slug=tool_slug)
    return BackofficeProductDetailResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.patch("/products/{tool_slug}", response_model=BackofficeProductDetailResponse)
async def patch_product(
    tool_slug: str,
    payload: BackofficeProductPatchRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeProductDetailResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data, audit_ref = await service.patch_product_catalog(tool_slug=tool_slug, payload=payload)
    return BackofficeProductDetailResponse(
        data=data,
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.post("/products/{tool_slug}/publish", response_model=BackofficePublishResultResponse)
async def publish_product(
    tool_slug: str,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficePublishResultResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data, audit_ref = await service.publish_product_catalog(tool_slug=tool_slug)
    return BackofficePublishResultResponse(
        data=BackofficePublishResultDTO(
            id=data.id,
            collection="product_catalogs",
            operation="publish",
            status=data.status,
        ),
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.get("/runtime-configs/tools", response_model=BackofficeRuntimeConfigListResponse)
async def list_runtime_configs(
    request: Request,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: str | None = Query(None),
    keyword: str | None = Query(None),
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeRuntimeConfigListResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.list_runtime_configs(page=page, page_size=page_size, status=status, keyword=keyword)
    return BackofficeRuntimeConfigListResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.get("/runtime-configs/tools/{tool_slug}", response_model=BackofficeRuntimeConfigDetailResponse)
async def get_runtime_config(
    tool_slug: str,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeRuntimeConfigDetailResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.get_runtime_config(tool_slug=tool_slug)
    return BackofficeRuntimeConfigDetailResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.put("/runtime-configs/tools/{tool_slug}", response_model=BackofficeRuntimeConfigDetailResponse)
async def save_runtime_config(
    tool_slug: str,
    payload: BackofficeRuntimeConfigSaveRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeRuntimeConfigDetailResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data, audit_ref = await service.save_runtime_config(tool_slug=tool_slug, payload=payload)
    return BackofficeRuntimeConfigDetailResponse(
        data=data,
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.post("/runtime-configs/tools/{tool_slug}/publish", response_model=BackofficePublishResultResponse)
async def publish_runtime_config(
    tool_slug: str,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficePublishResultResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data, audit_ref = await service.publish_runtime_config(tool_slug=tool_slug)
    return BackofficePublishResultResponse(
        data=BackofficePublishResultDTO(
            id=data.id,
            collection="tool_runtime_configs",
            operation="publish",
            status=data.status,
        ),
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.get("/runtime-configs/tools/{tool_slug}/versions", response_model=BackofficeRuntimeConfigVersionListResponse)
async def list_runtime_config_versions(
    tool_slug: str,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeRuntimeConfigVersionListResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.list_runtime_config_versions(tool_slug=tool_slug)
    return BackofficeRuntimeConfigVersionListResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.post("/runtime-configs/tools/{tool_slug}/rollback", response_model=BackofficeRuntimeConfigDetailResponse)
async def rollback_runtime_config(
    tool_slug: str,
    payload: BackofficeRuntimeConfigRollbackRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeRuntimeConfigDetailResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data, audit_ref = await service.rollback_runtime_config(tool_slug=tool_slug, version=payload.version)
    return BackofficeRuntimeConfigDetailResponse(
        data=data,
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.get("/ops-config", response_model=BackofficeOpsConfigResponse)
async def get_ops_config(
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeOpsConfigResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.get_ops_config()
    return BackofficeOpsConfigResponse(
        data=BackofficeOpsConfigDTO(id=data.id or None, collection=data.collection, data=data.data),
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.put("/ops-config", response_model=BackofficeOpsConfigResponse)
async def save_ops_config(
    payload: BackofficeOpsConfigMutationRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeOpsConfigResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data, audit_ref = await service.save_ops_config(data=payload.data, publish=payload.publish)
    return BackofficeOpsConfigResponse(
        data=BackofficeOpsConfigDTO(id=data.id, collection=data.collection, data=data.data),
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.get("/billing-analytics", response_model=BackofficeBillingAnalyticsResponse)
async def get_billing_analytics(
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeBillingAnalyticsResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.get_billing_analytics()
    return BackofficeBillingAnalyticsResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.post("/compliance/tickets", response_model=BackofficeComplianceResponse)
async def create_compliance_ticket(
    payload: BackofficeComplianceRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeComplianceResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data, audit_ref = await service.create_compliance_ticket(action=payload.action)
    return BackofficeComplianceResponse(
        data=data,
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )


@router.get("/audit/logs", response_model=BackofficeAuditListResponse)
async def list_audit_logs(
    request: Request,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    action: str | None = Query(None),
    user_id: str | None = Query(None),
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeAuditListResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.list_audit_logs(page=page, page_size=page_size, action=action, user_id=user_id)
    return BackofficeAuditListResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.get("/access/users", response_model=BackofficeAccessListResponse)
async def list_access_users(
    request: Request,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    keyword: str | None = Query(None),
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeAccessListResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data = await service.list_access_users(page=page, page_size=page_size, keyword=keyword)
    return BackofficeAccessListResponse(
        data=data,
        meta=BackofficeService.create_meta(request_id=service.request_id, operator=_resolve_operator(user)),
    )


@router.patch("/access/users/{target_user_id}", response_model=BackofficeRoleAssignmentResponse)
async def update_access_user(
    target_user_id: str,
    payload: BackofficeRoleAssignmentUpdateRequest,
    request: Request,
    user: AdminUser = Depends(get_current_admin_user),
    session: AsyncSession = Depends(get_db_session),
) -> BackofficeRoleAssignmentResponse:
    service = BackofficeService(session, user=user, request_id=_resolve_request_id(request))
    data, audit_ref = await service.update_access_user(
        user_id=target_user_id,
        role=payload.role,
        backoffice_enabled=payload.backoffice_enabled,
    )
    return BackofficeRoleAssignmentResponse(
        data=data,
        meta=BackofficeService.create_meta(
            request_id=service.request_id,
            operator=_resolve_operator(user),
            audit_ref=audit_ref,
        ),
    )
