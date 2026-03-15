"""LLMService 单元测试。"""

from app.services.llm_service import LLMService


def test_extract_output_text_prefers_top_level_output_text() -> None:
    payload = {"output_text": "hello world"}
    assert LLMService._extract_output_text(payload) == "hello world"


def test_extract_output_text_from_output_content_blocks() -> None:
    payload = {
        "output": [
            {
                "type": "message",
                "content": [
                    {"type": "output_text", "text": "hello"},
                    {"type": "output_text", "text": " world"},
                ],
            }
        ]
    }
    assert LLMService._extract_output_text(payload) == "hello world"


def test_model_unavailable_message_detection() -> None:
    assert LLMService._is_model_unavailable_message("model gpt-5.4 not found")
    assert not LLMService._is_model_unavailable_message("rate limit exceeded")
