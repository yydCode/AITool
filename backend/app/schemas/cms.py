"""CMS 相关 schema。"""

from pydantic import BaseModel


class CmsSsoBridgeResponse(BaseModel):
    """业务登录态换取 CMS 会话后的跳转信息。"""

    studio_url: str
    expires_at: int
    role: str
