"""认证接口测试。"""

from typing import cast

from fastapi.testclient import TestClient


def _register(client: TestClient, email: str = "demo@example.com") -> dict[str, object]:
    response = client.post(
        "/api/v1/auth/register",
        json={"email": email, "name": "Demo", "password": "password123"},
    )
    assert response.status_code == 200
    return cast(dict[str, object], response.json())


def test_register_login_and_me(client: TestClient) -> None:
    register_payload = _register(client)

    token = register_payload["access_token"]
    response_me = client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {token}"})
    assert response_me.status_code == 200
    assert response_me.json()["email"] == "demo@example.com"

    response_login = client.post(
        "/api/v1/auth/login",
        json={"email": "demo@example.com", "password": "password123"},
    )
    assert response_login.status_code == 200
    assert response_login.json()["token_type"] == "bearer"


def test_register_duplicate_email(client: TestClient) -> None:
    _register(client)

    duplicated = client.post(
        "/api/v1/auth/register",
        json={"email": "demo@example.com", "name": "Demo2", "password": "password123"},
    )
    assert duplicated.status_code == 409


def test_register_duplicate_email_localizes_with_accept_language(client: TestClient) -> None:
    _register(client, email="localized@example.com")

    duplicated = client.post(
        "/api/v1/auth/register",
        headers={"Accept-Language": "zh-CN,zh;q=0.9"},
        json={"email": "localized@example.com", "name": "Demo2", "password": "password123"},
    )
    assert duplicated.status_code == 409
    assert duplicated.json()["detail"] == "该邮箱已注册。"


def test_register_duplicate_email_localizes_with_french_x_locale(client: TestClient) -> None:
    _register(client, email="fr@example.com")

    duplicated = client.post(
        "/api/v1/auth/register",
        headers={"X-Locale": "fr"},
        json={"email": "fr@example.com", "name": "Demo2", "password": "password123"},
    )
    assert duplicated.status_code == 409
    assert duplicated.json()["detail"] == "Cet e-mail est déjà enregistré."


def test_register_duplicate_email_localizes_with_spanish_accept_language(client: TestClient) -> None:
    _register(client, email="es@example.com")

    duplicated = client.post(
        "/api/v1/auth/register",
        headers={"Accept-Language": "es-ES,es;q=0.9"},
        json={"email": "es@example.com", "name": "Demo2", "password": "password123"},
    )
    assert duplicated.status_code == 409
    assert duplicated.json()["detail"] == "Este correo electrónico ya está registrado."


def test_register_duplicate_email_falls_back_to_english_for_unknown_locale(client: TestClient) -> None:
    _register(client, email="fallback@example.com")

    duplicated = client.post(
        "/api/v1/auth/register",
        headers={"X-Locale": "de"},
        json={"email": "fallback@example.com", "name": "Demo2", "password": "password123"},
    )
    assert duplicated.status_code == 409
    assert duplicated.json()["detail"] == "This email is already registered."
