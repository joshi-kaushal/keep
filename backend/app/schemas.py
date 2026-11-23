from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, Field


class ItemOut(BaseModel):
    id: str
    kind: str
    context: str
    content: str
    original: Optional[str] = None
    source: str
    metadata: dict[str, Any] = Field(default_factory=dict, alias="meta")
    created_at: datetime

    class Config:
        from_attributes = True
        populate_by_name = True


class ItemDetailOut(ItemOut):
    url: Optional[str] = None
    content_type: str = "note"
    auto_tags: list[str] = Field(default_factory=list)
    enrichment_status: str = "skipped"
    updated_at: Optional[datetime] = None


class ItemUpdate(BaseModel):
    content: Optional[str] = None
    url: Optional[str] = None
    auto_tags: Optional[list[str]] = None
    kind: Optional[str] = None


class ItemListResponse(BaseModel):
    items: list[ItemDetailOut]
    total: int
    limit: int
    offset: int


class ChatRequest(BaseModel):
    message: str


class ChatSourceItem(BaseModel):
    id: str
    content: str
    url: Optional[str] = None
    content_type: str = "note"
    auto_tags: list[str] = Field(default_factory=list)


class ChatResponse(BaseModel):
    reply: str
    action: str  # "keep" | "ai" | "list"
    sources: list[ChatSourceItem] = Field(default_factory=list)


class IngestRequest(BaseModel):
    kind: str           # 'note' | 'link' | 'transcript'
    context: str        # 'text' | 'audio' | 'link'
    content: str
    original: Optional[str] = None
    url: Optional[str] = None
    title: Optional[str] = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class IngestResponse(BaseModel):
    id: str
    kind: str
