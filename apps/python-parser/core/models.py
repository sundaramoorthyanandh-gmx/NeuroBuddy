from pydantic import BaseModel
from typing import Any


class DocumentResponse(BaseModel):
    markdownContent: str
    metadata: dict[str, Any]
