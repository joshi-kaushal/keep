import asyncio
import logging
import re
from typing import Optional
from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.config import settings
from app.db.session import SessionLocal, get_db
from app.db.models import Item
from app.schemas import (
    ItemDetailOut,
    ItemListResponse,
    ItemUpdate,
    ChatRequest,
    ChatResponse,
    ChatSourceItem,
)
from app.routers.ingest import background_enrich_item
from app.services.enrichment import detect_content_type
from app.services.rag import embed_snippet, query_snippets_with_sources

logger = logging.getLogger(__name__)
router = APIRouter(prefix="", tags=["items"])


def verify_auth_and_user(
    x_extension_token: Optional[str] = Header(default=None),
    x_user_id: Optional[str] = Header(default=None),
) -> str:
    """Validate token if configured and resolve target user_id."""
    if settings.extension_token and x_extension_token != settings.extension_token:
        raise HTTPException(status_code=401, detail="Unauthorized")
    return (x_user_id or settings.default_user_id).strip()


async def background_reembed_item(
    item_id: str,
    content: str,
    tags: list[str],
    enriched_text: Optional[str],
):
    """Recomputes vector embedding after content or tags modification."""
    try:
        embedding = await asyncio.to_thread(embed_snippet, content, tags, enriched_text)
        def _persist():
            with SessionLocal() as db:
                item = db.query(Item).filter(Item.id == item_id).first()
                if item:
                    item.embedding = embedding
                    db.commit()
                    logger.info("Successfully re-embedded item %s", item_id)
        await asyncio.to_thread(_persist)
    except Exception as e:
        logger.error("Failed to re-embed item %s: %s", item_id, e)


@router.get("/items", response_model=ItemListResponse)
def list_items(
    q: Optional[str] = Query(default=None, description="Search term in content or URL"),
    kind: Optional[str] = Query(default=None, description="Filter by kind: note, link, transcript"),
    source: Optional[str] = Query(default=None, description="Filter by source: whatsapp, extension, esp32, bookmark, web"),
    content_type: Optional[str] = Query(default=None, description="Filter by content_type: note, youtube, instagram, twitter, link"),
    tag: Optional[str] = Query(default=None, description="Filter by tag present in auto_tags"),
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    user_id: str = Depends(verify_auth_and_user),
    db: Session = Depends(get_db),
):
    query = db.query(Item).filter(Item.user_id == user_id)

    if q:
        search_filter = f"%{q.strip()}%"
        query = query.filter(
            (Item.content.ilike(search_filter)) | (Item.url.ilike(search_filter))
        )
    if kind:
        query = query.filter(Item.kind == kind.strip())
    if source:
        query = query.filter(Item.source == source.strip())
    if content_type:
        query = query.filter(Item.content_type == content_type.strip())
    if tag:
        query = query.filter(Item.auto_tags.contains([tag.strip()]))

    total = query.count()
    items = query.order_by(desc(Item.created_at)).offset(offset).limit(limit).all()

    return ItemListResponse(
        items=items,
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/items/{item_id}", response_model=ItemDetailOut)
def get_item(
    item_id: str,
    user_id: str = Depends(verify_auth_and_user),
    db: Session = Depends(get_db),
):
    item = db.query(Item).filter(Item.id == item_id, Item.user_id == user_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@router.patch("/items/{item_id}", response_model=ItemDetailOut)
def update_item(
    item_id: str,
    body: ItemUpdate,
    background_tasks: BackgroundTasks,
    user_id: str = Depends(verify_auth_and_user),
    db: Session = Depends(get_db),
):
    item = db.query(Item).filter(Item.id == item_id, Item.user_id == user_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    should_reembed = False

    if body.content is not None and body.content.strip():
        item.content = body.content.strip()
        should_reembed = True

    if body.url is not None:
        item.url = body.url.strip() if body.url.strip() else None

    if body.kind is not None and body.kind in ("note", "link", "transcript"):
        item.kind = body.kind

    if body.auto_tags is not None:
        item.auto_tags = [t.strip() for t in body.auto_tags if t.strip()]
        should_reembed = True

    db.commit()
    db.refresh(item)

    if should_reembed:
        background_tasks.add_task(
            background_reembed_item,
            item.id,
            item.content,
            item.auto_tags or [],
            item.enriched_text,
        )

    return item


@router.delete("/items/{item_id}")
def delete_item(
    item_id: str,
    user_id: str = Depends(verify_auth_and_user),
    db: Session = Depends(get_db),
):
    item = db.query(Item).filter(Item.id == item_id, Item.user_id == user_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    db.delete(item)
    db.commit()
    return {"status": "deleted", "id": item_id}


@router.post("/chat", response_model=ChatResponse)
async def chat_handler(
    payload: ChatRequest,
    background_tasks: BackgroundTasks,
    user_id: str = Depends(verify_auth_and_user),
    db: Session = Depends(get_db),
):
    raw = payload.message.strip()
    if not raw:
        return ChatResponse(
            reply="Please provide a message or command.",
            action="none",
            sources=[],
        )

    lower = raw.lower()

    # 1. /keep command
    if lower.startswith("/keep"):
        body = raw[5:].lstrip()
        if not body:
            return ChatResponse(
                reply="Usage: `/keep <note or link>`",
                action="keep",
                sources=[],
            )

        content_type, extracted_url = detect_content_type(body)
        kind = "link" if content_type in ("link", "youtube", "instagram", "twitter") else "note"
        context = "link" if kind == "link" else "text"

        item = Item(
            user_id=user_id,
            kind=kind,
            context=context,
            content=body,
            source="web",
            meta={},
            url=extracted_url,
            content_type=content_type,
            auto_tags=[],
            enriched_text=None,
            enrichment_status="skipped",
            embedding=None,
        )
        db.add(item)
        db.commit()
        db.refresh(item)

        background_tasks.add_task(
            background_enrich_item,
            item.id,
            body,
            content_type,
            extracted_url,
        )

        return ChatResponse(
            reply=f"Saved {kind} successfully! ✨",
            action="keep",
            sources=[
                ChatSourceItem(
                    id=item.id,
                    content=item.content,
                    url=item.url,
                    content_type=item.content_type,
                    auto_tags=[],
                )
            ],
        )

    # 2. /list command
    if lower.startswith("/list"):
        parts = raw.split()
        n = 10
        if len(parts) >= 2 and parts[1].isdigit():
            n = min(int(parts[1]), 50)

        rows = (
            db.query(Item)
            .filter(Item.user_id == user_id)
            .order_by(desc(Item.created_at))
            .limit(n)
            .all()
        )

        if not rows:
            return ChatResponse(
                reply="No saved items found in your library.",
                action="list",
                sources=[],
            )

        lines = [f"{i+1}. {r.content}" for i, r in enumerate(rows)]
        reply_text = f"Here are your {len(rows)} most recent items:\n\n" + "\n".join(lines)
        sources = [
            ChatSourceItem(
                id=r.id,
                content=r.content,
                url=r.url,
                content_type=r.content_type,
                auto_tags=r.auto_tags or [],
            )
            for r in rows
        ]
        return ChatResponse(
            reply=reply_text,
            action="list",
            sources=sources,
        )

    # 3. /ai query or natural question
    query_text = raw
    if lower.startswith("/ai"):
        query_text = raw[3:].strip()

    if not query_text:
        return ChatResponse(
            reply="What would you like to ask about your notes?",
            action="ai",
            sources=[],
        )

    answer, retrieved_sources = await asyncio.to_thread(
        query_snippets_with_sources, user_id, query_text, db
    )
    sources = [
        ChatSourceItem(
            id=s["id"],
            content=s["content"],
            url=s.get("url"),
            content_type=s.get("content_type", "note"),
            auto_tags=s.get("auto_tags", []),
        )
        for s in retrieved_sources
    ]

    return ChatResponse(
        reply=answer,
        action="ai",
        sources=sources,
    )
