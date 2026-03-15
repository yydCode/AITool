"""后端基础烟雾测试."""

from fastapi.testclient import TestClient

from app.main import app


def test_health_check_endpoint() -> None:
    """健康检查接口应返回 200, 并携带 request_id 响应头."""
    client = TestClient(app)

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
    assert "X-Request-ID" in response.headers
