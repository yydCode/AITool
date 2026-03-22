"""配置解析测试."""

from typing import Any, cast

from _pytest.monkeypatch import MonkeyPatch

from app.config import Settings


def test_settings_accepts_json_cors_origins(monkeypatch: MonkeyPatch) -> None:
    monkeypatch.setenv("CORS_ORIGINS", '["http://103.183.3.74","http://localhost:3010"]')

    settings = cast(Any, Settings)(_env_file=None)

    assert settings.CORS_ORIGINS == ["http://103.183.3.74", "http://localhost:3010"]


def test_settings_accepts_compose_style_cors_origins(monkeypatch: MonkeyPatch) -> None:
    monkeypatch.setenv("CORS_ORIGINS", "[http://103.183.3.74,http://localhost:3010,http://localhost:3001]")

    settings = cast(Any, Settings)(_env_file=None)

    assert settings.CORS_ORIGINS == [
        "http://103.183.3.74",
        "http://localhost:3010",
        "http://localhost:3001",
    ]
