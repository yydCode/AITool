"""指标仓接口测试。"""

from __future__ import annotations

from fastapi.testclient import TestClient


def _register_workspace_user(client: TestClient, email: str) -> None:
    response = client.post(
        "/api/v1/auth/register",
        json={"email": email, "name": "Metrics Admin", "password": "password123"},
    )
    assert response.status_code == 200


def _admin_access_token(client: TestClient, email: str) -> str:
    login_response = client.post(
        "/api/v1/admin-auth/login",
        json={"email": email, "password": "password123"},
    )
    assert login_response.status_code == 200
    return str(login_response.json()["access_token"])


def test_metrics_endpoints_return_expected_shape(client: TestClient) -> None:
    email = "metrics@example.com"
    _register_workspace_user(client, email=email)
    token = _admin_access_token(client, email)
    headers = {"Authorization": f"Bearer {token}"}

    funnel_response = client.get("/api/v1/metrics/funnel", headers=headers)
    assert funnel_response.status_code == 200
    funnel_payload = funnel_response.json()
    for key in ["visitors", "registered", "activated", "paid", "repurchased"]:
        assert key in funnel_payload

    retention_response = client.get("/api/v1/metrics/retention", headers=headers)
    assert retention_response.status_code == 200
    retention_payload = retention_response.json()
    for key in ["base_users", "day_1", "day_7", "day_30"]:
        assert key in retention_payload

    cost_response = client.get("/api/v1/metrics/cost", headers=headers)
    assert cost_response.status_code == 200
    cost_payload = cost_response.json()
    for key in ["total_cost", "average_cost_per_success", "success_rate", "total_requests", "success_requests"]:
        assert key in cost_payload

    dashboard_response = client.get("/api/v1/metrics/dashboard", headers=headers)
    assert dashboard_response.status_code == 200
    dashboard_payload = dashboard_response.json()
    assert "funnel" in dashboard_payload
    assert "retention" in dashboard_payload
    assert "cost" in dashboard_payload
    assert isinstance(dashboard_payload["dictionary"], list)


def test_workspace_token_cannot_access_metrics(client: TestClient) -> None:
    response = client.post(
        "/api/v1/auth/register",
        json={"email": "metrics-workspace@example.com", "name": "Metrics Workspace", "password": "password123"},
    )
    assert response.status_code == 200
    workspace_token = response.json()["access_token"]

    metrics_response = client.get(
        "/api/v1/metrics/funnel",
        headers={"Authorization": f"Bearer {workspace_token}"},
    )
    assert metrics_response.status_code == 401
