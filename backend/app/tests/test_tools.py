"""工具接口测试。"""

from __future__ import annotations

import asyncio
import json
from collections.abc import AsyncGenerator
from typing import cast

from fastapi.testclient import TestClient
from pytest import MonkeyPatch
from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.models import User
from app.services.llm_service import ModelUnavailableError


async def _set_user_credits(email: str, credits: int) -> None:
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        if user is None:
            return

        user.credits = credits
        await session.commit()


def _register_and_get_token(client: TestClient, email: str = "tool@example.com") -> str:
    register = client.post(
        "/api/v1/auth/register",
        json={"email": email, "name": "Tool User", "password": "password123"},
    )
    assert register.status_code == 200
    return str(register.json()["access_token"])


def _parse_sse_lines(lines: list[str]) -> list[tuple[str, dict[str, object]]]:
    events: list[tuple[str, dict[str, object]]] = []
    current_event: str | None = None
    current_data: dict[str, object] | None = None

    for line in lines:
        if line.startswith("event: "):
            current_event = line.replace("event: ", "", 1)
        if line.startswith("data: "):
            current_data = cast(dict[str, object], json.loads(line.replace("data: ", "", 1)))
        if not line and current_event and current_data is not None:
            events.append((current_event, current_data))
            current_event = None
            current_data = None

    return events


def test_tools_list_and_detail(client: TestClient) -> None:
    response = client.get("/api/v1/tools")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["slug"] == "text-generator"

    detail = client.get("/api/v1/tools/text-generator")
    assert detail.status_code == 200
    assert detail.json()["default_model"] == "gpt-5.4"


def test_execute_tool_stream_success(client: TestClient, monkeypatch: MonkeyPatch) -> None:
    token = _register_and_get_token(client)

    async def fake_stream(self: object, *, model: str, prompt: str) -> AsyncGenerator[str, None]:
        _ = self
        _ = model
        _ = prompt
        yield "hello"
        yield " world"

    monkeypatch.setattr("app.services.llm_service.LLMService.chat_stream", fake_stream)

    with client.stream(
        "POST",
        "/api/v1/tools/text-generator/execute",
        headers={"Authorization": f"Bearer {token}"},
        json={"input": {"prompt": "say hi"}},
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "delta", "delta", "done"]
    done_event = events[-1][1]
    assert done_event["status"] == "success"


def test_execute_tool_insufficient_credits(client: TestClient, monkeypatch: MonkeyPatch) -> None:
    email = "credits@example.com"
    token = _register_and_get_token(client, email=email)
    asyncio.run(_set_user_credits(email=email, credits=0))

    async def fake_stream(self: object, *, model: str, prompt: str) -> AsyncGenerator[str, None]:
        _ = self
        _ = model
        _ = prompt
        yield "never"

    monkeypatch.setattr("app.services.llm_service.LLMService.chat_stream", fake_stream)

    with client.stream(
        "POST",
        "/api/v1/tools/text-generator/execute",
        headers={"Authorization": f"Bearer {token}"},
        json={"input": {"prompt": "say hi"}},
    ) as response:
        events = _parse_sse_lines(list(response.iter_lines()))

    assert events[0][0] == "error"
    assert events[0][1]["code"] == "INSUFFICIENT_CREDITS"


def test_execute_model_unavailable_strict_fail(client: TestClient, monkeypatch: MonkeyPatch) -> None:
    token = _register_and_get_token(client, email="model@example.com")

    async def unavailable_stream(self: object, *, model: str, prompt: str) -> AsyncGenerator[str, None]:
        _ = self
        _ = model
        _ = prompt
        raise ModelUnavailableError("gpt-5.4 not found")
        yield ""  # pragma: no cover

    monkeypatch.setattr("app.services.llm_service.LLMService.chat_stream", unavailable_stream)

    with client.stream(
        "POST",
        "/api/v1/tools/text-generator/execute",
        headers={"Authorization": f"Bearer {token}"},
        json={"input": {"prompt": "say hi"}},
    ) as response:
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["start", "error"]
    assert events[-1][1]["code"] == "MODEL_UNAVAILABLE"


def test_usage_list_after_execution(client: TestClient, monkeypatch: MonkeyPatch) -> None:
    token = _register_and_get_token(client, email="usage@example.com")

    async def fake_stream(self: object, *, model: str, prompt: str) -> AsyncGenerator[str, None]:
        _ = self
        _ = model
        _ = prompt
        yield "done"

    monkeypatch.setattr("app.services.llm_service.LLMService.chat_stream", fake_stream)

    client.post(
        "/api/v1/tools/text-generator/execute",
        headers={"Authorization": f"Bearer {token}"},
        json={"input": {"prompt": "record usage"}},
    )

    usage = client.get("/api/v1/users/me/usage", headers={"Authorization": f"Bearer {token}"})
    assert usage.status_code == 200
    payload = usage.json()
    assert payload["total"] == 1
    assert payload["items"][0]["tool_slug"] == "text-generator"
