"""后台独立认证接口测试。"""

from __future__ import annotations

from typing import Any, cast

from fastapi.testclient import TestClient


def _register_workspace_user(client: TestClient, email: str, password: str = "password123") -> None:
    response = client.post(
        "/api/v1/auth/register",
        json={"email": email, "name": "Admin Bootstrap", "password": password},
    )
    assert response.status_code == 200


def test_admin_login_refresh_logout_and_session(client: TestClient) -> None:
    email = "admin-auth@example.com"
    _register_workspace_user(client, email=email)

    login_response = client.post(
        "/api/v1/admin-auth/login",
        json={"email": email, "password": "password123"},
    )
    assert login_response.status_code == 200
    login_payload = cast(dict[str, Any], login_response.json())

    access_token = str(login_payload["access_token"])
    refresh_token = str(login_payload["refresh_token"])
    assert login_payload["profile"]["email"] == email
    assert login_payload["profile"]["role"] == "editor"

    session_response = client.get(
        "/api/v1/admin-auth/session",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert session_response.status_code == 200
    assert session_response.json()["profile"]["email"] == email

    refresh_response = client.post(
        "/api/v1/admin-auth/refresh",
        json={"refresh_token": refresh_token, "device_id": "browser-default"},
    )
    assert refresh_response.status_code == 200
    refresh_payload = cast(dict[str, Any], refresh_response.json())
    assert refresh_payload["refresh_token"] != refresh_token

    logout_response = client.post(
        "/api/v1/admin-auth/logout",
        headers={"Authorization": f"Bearer {refresh_payload['access_token']}"},
        json={"refresh_token": refresh_payload["refresh_token"]},
    )
    assert logout_response.status_code == 200
    assert logout_response.json()["ok"] is True


def test_workspace_token_cannot_access_admin_session(client: TestClient) -> None:
    email = "workspace-only@example.com"
    register_response = client.post(
        "/api/v1/auth/register",
        json={"email": email, "name": "Workspace", "password": "password123"},
    )
    assert register_response.status_code == 200

    workspace_token = register_response.json()["access_token"]
    session_response = client.get(
        "/api/v1/admin-auth/session",
        headers={"Authorization": f"Bearer {workspace_token}"},
    )
    assert session_response.status_code == 401
