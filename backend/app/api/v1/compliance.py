"""合规流程预留 API。"""

from __future__ import annotations

from uuid import uuid4

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db_session
from app.models import User
from app.repositories import AuditRepository
from app.schemas.compliance import ComplianceTicketResponse

router = APIRouter(prefix="/api/v1/compliance", tags=["compliance"])


@router.post("/data-export", response_model=ComplianceTicketResponse)
async def request_data_export(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> ComplianceTicketResponse:
    """触发数据导出工单(当前阶段为接口预留 + 审计落库)。"""
    ticket_id = f"export_{uuid4()}"
    await AuditRepository(session).create(
        user_id=user.id,
        action="compliance.data_export_requested",
        resource_type="compliance.ticket",
        resource_id=ticket_id,
        detail={"user_id": user.id},
    )
    await session.commit()
    return ComplianceTicketResponse(
        ticket_id=ticket_id,
        status="queued",
        message="data export request has been queued",
    )


@router.post("/data-delete", response_model=ComplianceTicketResponse)
async def request_data_deletion(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> ComplianceTicketResponse:
    """触发数据删除工单(当前阶段为接口预留 + 审计落库)。"""
    ticket_id = f"delete_{uuid4()}"
    await AuditRepository(session).create(
        user_id=user.id,
        action="compliance.data_delete_requested",
        resource_type="compliance.ticket",
        resource_id=ticket_id,
        detail={"user_id": user.id},
    )
    await session.commit()
    return ComplianceTicketResponse(
        ticket_id=ticket_id,
        status="queued",
        message="data deletion request has been queued",
    )


@router.post("/keys/rotate", response_model=ComplianceTicketResponse)
async def request_key_rotation(
    user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db_session),
) -> ComplianceTicketResponse:
    """触发密钥轮换工单(当前阶段为接口预留 + 审计落库)。"""
    ticket_id = f"key_rotate_{uuid4()}"
    await AuditRepository(session).create(
        user_id=user.id,
        action="compliance.key_rotation_requested",
        resource_type="compliance.ticket",
        resource_id=ticket_id,
        detail={"user_id": user.id},
    )
    await session.commit()
    return ComplianceTicketResponse(
        ticket_id=ticket_id,
        status="queued",
        message="key rotation request has been queued",
    )
