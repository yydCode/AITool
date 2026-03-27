"""后端用户可见文案的国际化基础设施。"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Literal, cast

Locale = Literal["en", "zh-CN"]
MessageKey = Literal[
    "asset_not_found",
    "email_already_exists",
    "execution_failed",
    "image_provider_failed",
    "input_asset_required_for_image_tools",
    "insufficient_credits",
    "invalid_credentials",
    "invalid_token",
    "missing_bearer_token",
    "missing_token_subject",
    "model_unavailable",
    "prompt_required_for_text_tools",
    "request_validation_failed",
    "tool_not_found",
    "unsupported_tool",
    "user_not_found",
]

DEFAULT_LOCALE: Locale = "en"
SUPPORTED_LOCALES: tuple[Locale, ...] = ("en", "zh-CN")

_MESSAGE_TEMPLATES: Mapping[Locale, Mapping[MessageKey, str]] = {
    "en": {
        "asset_not_found": "Asset not found.",
        "email_already_exists": "This email is already registered.",
        "execution_failed": "The execution failed. Please try again.",
        "image_provider_failed": "The image provider failed to process this request.",
        "input_asset_required_for_image_tools": "An input image is required for image tools.",
        "insufficient_credits": "Not enough credits. You need at least {required_credits}.",
        "invalid_credentials": "The email or password is incorrect.",
        "invalid_token": "Your login session is invalid. Please sign in again.",
        "missing_bearer_token": "Please sign in before calling this endpoint.",
        "missing_token_subject": "Your login session is incomplete. Please sign in again.",
        "model_unavailable": "The selected model is temporarily unavailable.",
        "prompt_required_for_text_tools": "A prompt is required for text tools.",
        "request_validation_failed": (
            "The request payload is invalid. "
            "Please review the submitted fields and try again."
        ),
        "tool_not_found": "The requested tool was not found.",
        "unsupported_tool": "This tool does not support the requested operation.",
        "user_not_found": "The current user could not be found. Please sign in again.",
    },
    "zh-CN": {
        "asset_not_found": "资源不存在。",
        "email_already_exists": "该邮箱已注册。",
        "execution_failed": "执行失败, 请稍后重试。",
        "image_provider_failed": "图片供应商处理失败, 请稍后重试。",
        "input_asset_required_for_image_tools": "图片工具必须提供输入图片。",
        "insufficient_credits": "额度不足, 至少需要 {required_credits} 点。",
        "invalid_credentials": "邮箱或密码不正确。",
        "invalid_token": "当前登录态无效, 请重新登录。",
        "missing_bearer_token": "调用该接口前请先登录。",
        "missing_token_subject": "当前登录态不完整, 请重新登录。",
        "model_unavailable": "当前所选模型暂时不可用。",
        "prompt_required_for_text_tools": "文本工具必须提供提示词。",
        "request_validation_failed": "请求参数不合法, 请检查提交内容后重试。",
        "tool_not_found": "未找到指定工具。",
        "unsupported_tool": "该工具不支持当前操作。",
        "user_not_found": "未找到当前用户, 请重新登录。",
    },
}


def normalize_locale_candidate(value: str | None) -> Locale | None:
    """把外部传入的 locale 候选值归一化到当前后端支持的语言集合。"""
    if value is None:
        return None

    candidate = value.strip()
    if not candidate:
        return None

    lowered = candidate.lower()
    if lowered.startswith("zh"):
        return "zh-CN"
    if lowered.startswith("en"):
        return "en"

    return None


def resolve_locale(*, preferred_locale: str | None, accept_language: str | None) -> Locale:
    """按照 `X-Locale -> Accept-Language -> 默认值` 的顺序解析请求语言。"""
    normalized_preferred = normalize_locale_candidate(preferred_locale)
    if normalized_preferred is not None:
        return normalized_preferred

    if accept_language:
        for item in accept_language.split(","):
            normalized_candidate = normalize_locale_candidate(item.split(";")[0])
            if normalized_candidate is not None:
                return normalized_candidate

    return DEFAULT_LOCALE


def translate_message(message_key: MessageKey, *, locale: Locale, **kwargs: str | int) -> str:
    """根据 locale 取出模板并完成简单格式化。"""
    template = _MESSAGE_TEMPLATES[locale][message_key]
    return template.format(**kwargs)


def get_request_locale_from_state(request_locale: object) -> Locale:
    """从 `request.state.locale` 中安全取回 locale, 未知值统一回退默认语言。"""
    if request_locale in SUPPORTED_LOCALES:
        return cast(Locale, request_locale)
    return DEFAULT_LOCALE
