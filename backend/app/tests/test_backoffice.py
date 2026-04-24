"""Backoffice BFF 接口测试。"""

from __future__ import annotations

import asyncio
from typing import Any, cast

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models import AdminUser
from app.services.backoffice_service import BackofficeService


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
    assert payload["data"]["role"] == "admin"
    assert payload["meta"]["request_id"]
    assert payload["meta"]["action_id"]
    assert payload["meta"]["operator"]
    assert payload["meta"]["timestamp"]


def test_admin_can_update_access_control(client: TestClient) -> None:
    _register_workspace_user(client, email="bo-admin@example.com")
    admin_session = _admin_login(client, email="bo-admin@example.com")

    _register_workspace_user(client, email="bo-target@example.com")
    target_session = _admin_login(client, email="bo-target@example.com")

    admin_profile = cast(dict[str, Any], admin_session["profile"])
    target_profile = cast(dict[str, Any], target_session["profile"])
    _set_admin_access(admin_user_id=str(admin_profile["id"]), role="admin", is_active=True)

    response = client.patch(
        f"/api/v1/backoffice/access/users/{target_profile['id']}",
        headers={"Authorization": f"Bearer {admin_session['access_token']}"},
        json={"role": "admin", "backoffice_enabled": True},
    )
    assert response.status_code == 200

    payload = cast(dict[str, Any], response.json())
    assert payload["data"]["role"] == "admin"
    assert payload["data"]["raw_cms_role"] == "admin"
    assert payload["meta"]["audit_ref"]


def test_admin_can_update_access_and_create_compliance_ticket(client: TestClient) -> None:
    _register_workspace_user(client, email="bo-admin-action@example.com")
    admin_session = _admin_login(client, email="bo-admin-action@example.com")

    _register_workspace_user(client, email="bo-admin-action-target@example.com")
    another_session = _admin_login(client, email="bo-admin-action-target@example.com")
    another_profile = cast(dict[str, Any], another_session["profile"])
    admin_profile = cast(dict[str, Any], admin_session["profile"])
    _set_admin_access(admin_user_id=str(admin_profile["id"]), role="admin", is_active=True)

    access_response = client.patch(
        f"/api/v1/backoffice/access/users/{another_profile['id']}",
        headers={"Authorization": f"Bearer {admin_session['access_token']}"},
        json={"role": "admin", "backoffice_enabled": True},
    )
    assert access_response.status_code == 200

    compliance_response = client.post(
        "/api/v1/backoffice/compliance/tickets",
        headers={"Authorization": f"Bearer {admin_session['access_token']}"},
        json={"action": "data_export"},
    )
    assert compliance_response.status_code == 200


def test_disabled_admin_cannot_read_or_write_backoffice_modules(client: TestClient) -> None:
    _register_workspace_user(client, email="bo-admin-disabled@example.com")
    admin_session = _admin_login(client, email="bo-admin-disabled@example.com")
    admin_profile = cast(dict[str, Any], admin_session["profile"])

    _set_admin_access(admin_user_id=str(admin_profile["id"]), role="admin", is_active=False)

    content_write_response = client.post(
        "/api/v1/backoffice/content/home-pages/draft",
        headers={"Authorization": f"Bearer {admin_session['access_token']}"},
        json={"data": {"title": "Forbidden write"}},
    )
    assert content_write_response.status_code == 403

    ops_write_response = client.put(
        "/api/v1/backoffice/ops-config",
        headers={"Authorization": f"Bearer {admin_session['access_token']}"},
        json={"data": {"redirects": [], "experiments": []}, "publish": False},
    )
    assert ops_write_response.status_code == 403

    billing_read_response = client.get(
        "/api/v1/backoffice/billing-analytics",
        headers={"Authorization": f"Bearer {admin_session['access_token']}"},
    )
    assert billing_read_response.status_code == 403

    audit_read_response = client.get(
        "/api/v1/backoffice/audit/logs",
        headers={"Authorization": f"Bearer {admin_session['access_token']}"},
    )
    assert audit_read_response.status_code == 403


def test_admin_can_manage_seo_products_and_runtime_configs(client: TestClient) -> None:
    _register_workspace_user(client, email="bo-module-admin@example.com")
    session_payload = _admin_login(client, email="bo-module-admin@example.com")
    token = str(session_payload["access_token"])
    headers = {"Authorization": f"Bearer {token}"}

    seo_save_response = client.put(
        "/api/v1/backoffice/seo/entities/home-pages/home",
        headers=headers,
        json={
            "locale": "en",
            "meta_title": "Home meta title",
            "meta_description": "This is a valid SEO description for home page entry.",
            "canonical_url": "https://example.com/",
            "robots_index": True,
            "robots_follow": True,
        },
    )
    assert seo_save_response.status_code == 200

    seo_list_response = client.get("/api/v1/backoffice/seo/entities?entity_type=home-pages", headers=headers)
    assert seo_list_response.status_code == 200
    seo_list_payload = cast(dict[str, Any], seo_list_response.json())
    assert seo_list_payload["data"]["total"] >= 1

    seo_publish_response = client.post(
        "/api/v1/backoffice/seo/entities/home-pages/home/publish",
        headers=headers,
        json={},
    )
    assert seo_publish_response.status_code == 200
    assert seo_publish_response.json()["data"]["operation"] == "publish"

    seo_versions_response = client.get("/api/v1/backoffice/seo/entities/home-pages/home/versions", headers=headers)
    assert seo_versions_response.status_code == 200
    seo_versions_payload = cast(dict[str, Any], seo_versions_response.json())
    assert len(seo_versions_payload["data"]["items"]) >= 2

    seo_rollback_response = client.post(
        "/api/v1/backoffice/seo/entities/home-pages/home/rollback",
        headers=headers,
        json={"locale": "en", "version": 1},
    )
    assert seo_rollback_response.status_code == 200
    seo_rollback_payload = cast(dict[str, Any], seo_rollback_response.json())
    assert seo_rollback_payload["data"]["entries"][0]["status"] == "draft"

    seo_validate_response = client.post(
        "/api/v1/backoffice/seo/validate",
        headers=headers,
        json={
            "meta_title": "short",
            "meta_description": "desc",
            "canonical_url": "/invalid-canonical",
            "robots_index": True,
            "robots_follow": True,
        },
    )
    assert seo_validate_response.status_code == 200
    seo_validate_payload = cast(dict[str, Any], seo_validate_response.json())
    assert seo_validate_payload["data"]["passed"] is False
    assert any(item["code"] == "SEO_CANONICAL_INVALID" for item in seo_validate_payload["data"]["issues"])

    product_patch_response = client.patch(
        "/api/v1/backoffice/products/background-remover",
        headers=headers,
        json={
            "display_name": "Background Remover",
            "summary": "Managed by unified backoffice.",
            "status": "draft",
            "entry_strategy": "workspace_only",
            "sort_order": 10,
        },
    )
    assert product_patch_response.status_code == 200

    product_reorder_response = client.post(
        "/api/v1/backoffice/products/reorder",
        headers=headers,
        json={"items": [{"tool_slug": "background-remover", "sort_order": 1}]},
    )
    assert product_reorder_response.status_code == 200
    assert product_reorder_response.json()["data"]["operation"] == "reorder"

    product_publish_response = client.post("/api/v1/backoffice/products/background-remover/publish", headers=headers)
    assert product_publish_response.status_code == 200

    runtime_save_response = client.put(
        "/api/v1/backoffice/runtime-configs/tools/background-remover",
        headers=headers,
        json={
            "primary_provider": "fal",
            "primary_model": "fal-ai/bria/background/remove",
            "fallback_provider": "fal",
            "fallback_model": "fal-ai/bria/background/remove",
            "timeout_seconds": 120,
            "retry_policy": {"max_attempts": 2},
            "cost_guardrail": {"max_usd": 0.3},
        },
    )
    assert runtime_save_response.status_code == 200

    runtime_publish_response = client.post(
        "/api/v1/backoffice/runtime-configs/tools/background-remover/publish",
        headers=headers,
    )
    assert runtime_publish_response.status_code == 200

    runtime_versions_response = client.get(
        "/api/v1/backoffice/runtime-configs/tools/background-remover/versions",
        headers=headers,
    )
    assert runtime_versions_response.status_code == 200
    runtime_versions_payload = cast(dict[str, Any], runtime_versions_response.json())
    assert len(runtime_versions_payload["data"]["items"]) >= 2

    runtime_rollback_response = client.post(
        "/api/v1/backoffice/runtime-configs/tools/background-remover/rollback",
        headers=headers,
        json={"version": 1},
    )
    assert runtime_rollback_response.status_code == 200
    assert runtime_rollback_response.json()["data"]["status"] == "draft"


def test_admin_can_create_content_draft_from_multilingual_snapshot(
    client: TestClient,
    monkeypatch: Any,
) -> None:
    """
    回归校验: 后台以 `locale=all` 读取到的多语言快照可以直接用于新建草稿。

    该场景对应控制台“新建草稿”从编辑器 JSON 直接提交:
    - 若写入端未携带 locale=all, Payload 会把多语言对象当作单语言值写入;
    - SQLite 会在 text/textarea 字段上触发 object bind 报错, 最终表现为前端 502。
    """

    _register_workspace_user(client, email="bo-content-create-from-snapshot@example.com")
    session_payload = _admin_login(client, email="bo-content-create-from-snapshot@example.com")
    token = str(session_payload["access_token"])
    headers = {"Authorization": f"Bearer {token}"}

    captured_params: list[dict[str, str] | None] = []

    async def _fake_payload_request(
        self: BackofficeService,
        method: str,
        path: str,
        *,
        params: dict[str, str] | None = None,
        json_data: dict[str, object] | None = None,
        allow_admin_jwt: bool = False,
    ) -> dict[str, object]:
        _ = self, json_data, allow_admin_jwt
        if method == "POST" and path == "/api/home-pages":
            captured_params.append(params)
            return {
                "id": "draft-locale-all",
                "_status": "draft",
                "title": {"en": "Snapshot Draft"},
            }
        raise AssertionError(f"unexpected payload request: {method} {path}")

    monkeypatch.setattr(BackofficeService, "_payload_request", _fake_payload_request)

    snapshot = {
        "seoMeta": {
            "metaTitle": {"en": "meta-title"},
            "metaDescription": {"en": "meta-description"},
        },
        "title": {"en": "snapshot-title"},
    }

    create_response = client.post(
        "/api/v1/backoffice/content/home-pages/draft",
        headers=headers,
        json={"data": snapshot},
    )
    assert create_response.status_code == 200
    create_payload = cast(dict[str, Any], create_response.json())
    assert str(create_payload["data"]["id"]).strip()
    assert create_payload["data"]["data"]["doc"]["_status"] == "draft"
    assert captured_params == [{"locale": "all"}]


def test_admin_can_bootstrap_seo_entries(client: TestClient, monkeypatch: Any) -> None:
    _register_workspace_user(client, email="bo-seo-bootstrap@example.com")
    session_payload = _admin_login(client, email="bo-seo-bootstrap@example.com")
    token = str(session_payload["access_token"])
    headers = {"Authorization": f"Bearer {token}"}

    async def _fake_payload_request(
        self: BackofficeService,
        method: str,
        path: str,
        *,
        params: dict[str, str] | None = None,
        json_data: dict[str, object] | None = None,
        allow_admin_jwt: bool = False,
    ) -> dict[str, object]:
        _ = self, params, json_data, allow_admin_jwt
        if method != "GET":
            raise AssertionError(f"unexpected method: {method}")
        if path == "/api/home-pages":
            return {
                "docs": [
                    {
                        "id": "home-doc",
                        "seoMeta": {
                            "metaTitle": {"en": "Home Title", "zh-CN": "首页标题"},
                            "metaDescription": {"en": "Home Description", "zh-CN": "首页描述"},
                            "canonical": {"en": "https://example.com/", "zh-CN": "https://example.com/zh-cn"},
                            "robots": {"index": True, "follow": True},
                        },
                    }
                ]
            }
        return {"docs": []}

    monkeypatch.setattr(BackofficeService, "_payload_request", _fake_payload_request)

    bootstrap_response = client.post(
        "/api/v1/backoffice/seo/bootstrap",
        headers=headers,
        json={"overwrite": False},
    )
    assert bootstrap_response.status_code == 200
    bootstrap_payload = cast(dict[str, Any], bootstrap_response.json())
    assert bootstrap_payload["data"]["operation"] == "bootstrap"
    assert "created:" in bootstrap_payload["data"]["status"]

    list_response = client.get("/api/v1/backoffice/seo/entities?entity_type=home-pages", headers=headers)
    assert list_response.status_code == 200
    list_payload = cast(dict[str, Any], list_response.json())
    assert list_payload["data"]["total"] >= 1


def test_disabled_admin_cannot_write_new_backoffice_modules(client: TestClient) -> None:
    _register_workspace_user(client, email="bo-module-admin-disabled@example.com")
    session_payload = _admin_login(client, email="bo-module-admin-disabled@example.com")
    profile = cast(dict[str, Any], session_payload["profile"])
    _set_admin_access(admin_user_id=str(profile["id"]), role="admin", is_active=False)

    token = str(session_payload["access_token"])
    headers = {"Authorization": f"Bearer {token}"}

    seo_write_response = client.put(
        "/api/v1/backoffice/seo/entities/home-pages/home",
        headers=headers,
        json={
            "locale": "en",
            "meta_title": "Home title for disabled admin write",
            "meta_description": "This write should be denied by RBAC control.",
        },
    )
    assert seo_write_response.status_code == 403

    product_write_response = client.patch(
        "/api/v1/backoffice/products/background-remover",
        headers=headers,
        json={"display_name": "Should fail"},
    )
    assert product_write_response.status_code == 403

    runtime_write_response = client.put(
        "/api/v1/backoffice/runtime-configs/tools/background-remover",
        headers=headers,
        json={"primary_provider": "fal", "primary_model": "fal-ai/bria/background/remove"},
    )
    assert runtime_write_response.status_code == 403

    seo_read_response = client.get("/api/v1/backoffice/seo/entities", headers=headers)
    assert seo_read_response.status_code == 403

    product_read_response = client.get("/api/v1/backoffice/products", headers=headers)
    assert product_read_response.status_code == 403

    runtime_read_response = client.get("/api/v1/backoffice/runtime-configs/tools", headers=headers)
    assert runtime_read_response.status_code == 403
