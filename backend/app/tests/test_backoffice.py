"""Backoffice BFF 接口测试。"""

from __future__ import annotations

import asyncio
from typing import Any, cast

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models import AdminUser


class AdminSessionPayload(dict[str, Any]):
    """便于标注测试辅助函数返回值的结构化字典。"""


def _register_workspace_user(client: TestClient, email: str) -> None:
    response = client.post(
        "/api/v1/auth/register",
        json={"email": email, "name": "Backoffice User", "password": "password123"},
    )
    assert response.status_code == 200


def _admin_login(client: TestClient, email: str) -> AdminSessionPayload:
    response = client.post(
        "/api/v1/admin-auth/login",
        json={"email": email, "password": "password123"},
    )
    assert response.status_code == 200
    return cast(AdminSessionPayload, response.json())


def _set_admin_access(*, admin_user_id: str, role: str, is_active: bool) -> None:
    """在测试中直接更新后台账号权限, 验证不同角色的端到端授权行为。"""

    async def _update() -> None:
        async with AsyncSessionLocal() as session:
            result = await session.execute(select(AdminUser).where(AdminUser.id == admin_user_id))
            admin_user = result.scalar_one_or_none()
            assert admin_user is not None
            admin_user.role = role
            admin_user.is_active = is_active
            await session.commit()

    asyncio.run(_update())


def test_backoffice_overview_returns_meta_envelope(client: TestClient) -> None:
    _register_workspace_user(client, email="bo-overview@example.com")
    admin_session = _admin_login(client, email="bo-overview@example.com")
    token = str(admin_session["access_token"])

    response = client.get("/api/v1/backoffice/overview", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200

    payload = cast(dict[str, Any], response.json())
    assert payload["data"]["role"] == "editor"
    assert payload["meta"]["request_id"]
    assert payload["meta"]["action_id"]
    assert payload["meta"]["operator"]
    assert payload["meta"]["timestamp"]


def test_owner_can_update_access_control(client: TestClient) -> None:
    _register_workspace_user(client, email="bo-owner@example.com")
    owner_session = _admin_login(client, email="bo-owner@example.com")

    _register_workspace_user(client, email="bo-target@example.com")
    target_session = _admin_login(client, email="bo-target@example.com")

    owner_profile = cast(dict[str, Any], owner_session["profile"])
    target_profile = cast(dict[str, Any], target_session["profile"])
    _set_admin_access(admin_user_id=str(owner_profile["id"]), role="owner", is_active=True)

    response = client.patch(
        f"/api/v1/backoffice/access/users/{target_profile['id']}",
        headers={"Authorization": f"Bearer {owner_session['access_token']}"},
        json={"role": "analyst", "backoffice_enabled": True},
    )
    assert response.status_code == 200

    payload = cast(dict[str, Any], response.json())
    assert payload["data"]["role"] == "analyst"
    assert payload["data"]["raw_cms_role"] == "analyst"
    assert payload["meta"]["audit_ref"]


def test_editor_cannot_update_access_or_create_compliance_ticket(client: TestClient) -> None:
    _register_workspace_user(client, email="bo-editor@example.com")
    editor_session = _admin_login(client, email="bo-editor@example.com")

    _register_workspace_user(client, email="bo-editor-target@example.com")
    another_session = _admin_login(client, email="bo-editor-target@example.com")
    another_profile = cast(dict[str, Any], another_session["profile"])

    access_response = client.patch(
        f"/api/v1/backoffice/access/users/{another_profile['id']}",
        headers={"Authorization": f"Bearer {editor_session['access_token']}"},
        json={"role": "editor", "backoffice_enabled": True},
    )
    assert access_response.status_code == 403

    compliance_response = client.post(
        "/api/v1/backoffice/compliance/tickets",
        headers={"Authorization": f"Bearer {editor_session['access_token']}"},
        json={"action": "data_export"},
    )
    assert compliance_response.status_code == 403


def test_analyst_is_read_only_for_billing_and_audit(client: TestClient) -> None:
    _register_workspace_user(client, email="bo-analyst@example.com")
    analyst_session = _admin_login(client, email="bo-analyst@example.com")
    analyst_profile = cast(dict[str, Any], analyst_session["profile"])

    _set_admin_access(admin_user_id=str(analyst_profile["id"]), role="analyst", is_active=True)

    content_write_response = client.post(
        "/api/v1/backoffice/content/home-pages/draft",
        headers={"Authorization": f"Bearer {analyst_session['access_token']}"},
        json={"data": {"title": "Forbidden write"}},
    )
    assert content_write_response.status_code == 403

    ops_write_response = client.put(
        "/api/v1/backoffice/ops-config",
        headers={"Authorization": f"Bearer {analyst_session['access_token']}"},
        json={"data": {"redirects": [], "experiments": []}, "publish": False},
    )
    assert ops_write_response.status_code == 403

    billing_read_response = client.get(
        "/api/v1/backoffice/billing-analytics",
        headers={"Authorization": f"Bearer {analyst_session['access_token']}"},
    )
    assert billing_read_response.status_code == 200

    audit_read_response = client.get(
        "/api/v1/backoffice/audit/logs",
        headers={"Authorization": f"Bearer {analyst_session['access_token']}"},
    )
    assert audit_read_response.status_code == 200
