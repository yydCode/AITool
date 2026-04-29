"""公开 capability/job 链路测试。"""

from __future__ import annotations

import asyncio
import json
import threading
import time
from collections.abc import Iterator
from typing import cast

from fastapi.testclient import TestClient
from pytest import MonkeyPatch

from app.core.database import AsyncSessionLocal
from app.services.job_worker_service import JobWorkerService
from app.tests.test_tools import _parse_sse_lines, _register_and_get_token, _set_user_credits


def _job_payload(
    capability_slug: str,
    *,
    prompt: str | None = "Create a premium ecommerce hero image.",
    input_asset: dict[str, object] | None = None,
    mask_asset: dict[str, object] | None = None,
    reference_assets: list[dict[str, object]] | None = None,
    tool_options: dict[str, object] | None = None,
) -> dict[str, object]:
    payload: dict[str, object] = {
        "capability_slug": capability_slug,
        "input": {
            "tool_options": tool_options or {},
        },
    }
    input_payload = payload["input"]
    assert isinstance(input_payload, dict)
    if prompt is not None:
        input_payload["prompt"] = prompt
    if input_asset is not None:
        input_payload["input_asset"] = input_asset
    if mask_asset is not None:
        input_payload["mask_asset"] = mask_asset
    if reference_assets is not None:
        input_payload["reference_assets"] = reference_assets
    return payload


def test_capabilities_list_returns_three_public_groups(client: TestClient) -> None:
    response = client.get("/api/v1/capabilities")

    assert response.status_code == 200
    assert [item["slug"] for item in response.json()] == ["generate", "edit", "repair"]


def test_repair_job_requires_mask_asset(client: TestClient) -> None:
    token = _register_and_get_token(client, email="repair-mask@example.com")

    response = client.post(
        "/api/v1/jobs",
        headers={"Authorization": f"Bearer {token}"},
        json=_job_payload(
            "repair",
            input_asset={
                "url": "https://example.com/input.png",
                "mime_type": "image/png",
                "filename": "input.png",
            },
        ),
    )

    assert response.status_code == 400
    assert "mask" in json.dumps(response.json()).lower()


def test_create_generate_job_and_stream_success(client: TestClient, monkeypatch: MonkeyPatch) -> None:
    token = _register_and_get_token(client, email="capability-generate@example.com")
    poll_states: Iterator[str] = iter(["queued", "running", "done"])

    async def fake_submit(self: object, *, request: object, provider_model: str) -> object:
        del self, provider_model
        request_payload = request
        assert getattr(request_payload, "prompt", None) == "Create a premium ecommerce hero image."
        return type(
            "SubmittedTask",
            (),
            {
                "provider_task_id": "task-apimart-001",
                "raw_response": {"task_id": "task-apimart-001"},
            },
        )()

    async def fake_poll(self: object, *, provider_task_id: str) -> object:
        del self
        assert provider_task_id == "task-apimart-001"
        status = next(poll_states)
        if status == "done":
            return type(
                "PolledTask",
                (),
                {
                    "status": "done",
                    "output_assets": [
                        type(
                            "ExecutionAsset",
                            (),
                            {
                                "url": "https://cdn.example.com/generated-image.png",
                                "role": "output",
                                "mime_type": "image/png",
                                "filename": "generated-image.png",
                                "width": 1536,
                                "height": 1024,
                                "size_bytes": 4096,
                            },
                        )()
                    ],
                    "cost": 0.12,
                    "raw_response": {"status": "done"},
                },
            )()

        return type(
            "PolledTask",
            (),
            {
                "status": status,
                "output_assets": [],
                "cost": 0.0,
                "raw_response": {"status": status},
            },
        )()

    monkeypatch.setattr("app.services.providers.ApimartGptImageProvider.submit", fake_submit)
    monkeypatch.setattr("app.services.providers.ApimartGptImageProvider.poll", fake_poll)

    create_response = client.post(
        "/api/v1/jobs",
        headers={"Authorization": f"Bearer {token}"},
        json=_job_payload("generate"),
    )

    assert create_response.status_code == 200
    assert create_response.json()["status"] == "queued"
    job_id = create_response.json()["id"]

    def run_worker() -> None:
        time.sleep(0.1)

        async def _process() -> None:
            async with AsyncSessionLocal() as session:
                worker = JobWorkerService(session)
                await worker.process_next_job()

        asyncio.run(_process())

    worker_thread = threading.Thread(target=run_worker, daemon=True)
    worker_thread.start()

    with client.stream(
        "GET",
        f"/api/v1/jobs/{job_id}/events",
        headers={"Authorization": f"Bearer {token}"},
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    worker_thread.join(timeout=3)
    assert [event for event, _ in events] == ["start", "progress", "progress", "done"]
    done_event = events[-1][1]
    assert done_event["status"] == "success"
    provider_trace = cast(dict[str, object], done_event["provider_trace"])
    output_assets = cast(list[dict[str, object]], done_event["output_assets"])
    assert provider_trace["provider"] == "apimart"
    assert output_assets[0]["url"] == "https://cdn.example.com/generated-image.png"

    detail_response = client.get(f"/api/v1/jobs/{job_id}", headers={"Authorization": f"Bearer {token}"})
    assert detail_response.status_code == 200
    detail = detail_response.json()
    assert detail["status"] == "done"
    assert detail["provider"] == "apimart"
    assert detail["output_assets"][0]["url"] == "https://cdn.example.com/generated-image.png"

    history_response = client.get("/api/v1/users/me/history", headers={"Authorization": f"Bearer {token}"})
    assert history_response.status_code == 200
    history_payload = history_response.json()
    assert history_payload["items"][0]["capability_slug"] == "generate"
    assert history_payload["items"][0]["tool_slug"] is None


def test_job_events_return_error_when_credits_are_insufficient(client: TestClient) -> None:
    email = "capability-credits@example.com"
    token = _register_and_get_token(client, email=email)
    asyncio.run(_set_user_credits(email=email, credits=0))

    create_response = client.post(
        "/api/v1/jobs",
        headers={"Authorization": f"Bearer {token}"},
        json=_job_payload("edit", input_asset={"url": "https://example.com/edit.png"}),
    )

    assert create_response.status_code == 200
    assert create_response.json()["status"] == "queued"
    job_id = create_response.json()["id"]

    async def _process() -> None:
        async with AsyncSessionLocal() as session:
            worker = JobWorkerService(session)
            await worker.process_next_job()

    asyncio.run(_process())

    with client.stream(
        "GET",
        f"/api/v1/jobs/{job_id}/events",
        headers={"Authorization": f"Bearer {token}"},
    ) as response:
        assert response.status_code == 200
        events = _parse_sse_lines(list(response.iter_lines()))

    assert [event for event, _ in events] == ["error"]
    error_event = events[0][1]
    assert error_event["code"] == "INSUFFICIENT_CREDITS"
