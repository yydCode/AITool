"""合规流程预留 schema。"""

from pydantic import BaseModel


class ComplianceTicketResponse(BaseModel):
    ticket_id: str
    status: str
    message: str
