import asyncio
import logging
from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.config import settings
from app.db.session import SessionLocal, get_db
from app.db.models import Item
from app.schemas import IngestRequest, IngestResponse
from app.services.enrichment import detect_content_type, enrich_url
from app.services.rag import generate_auto_tags, embed_snippet

logger = logging.getLogger(__name__)
router = APIRouter()


async def background_enrich_item(
    item_id: str,
    content: str,
    content_type: str,
    extracted_url: str | None,
):
    """Executes scraping, auto-tagging, and vector embedding asynchronously."""
    try:
        enriched_text, enrichment_status = await enrich_url(content_type, extracted_url)
        tags = await asyncio.to_thread(generate_auto_tags, content, enriched_text)
        embedding = await asyncio.to_thread(embed_snippet, content, tags, enriched_text)

        def _persist_enrichment():
            with SessionLocal() as db:
                item = db.query(Item).filter(Item.id == item_id).first()
                if item:
                    item.enriched_text = enriched_text
                    item.enrichment_status = enrichment_status
                    item.auto_tags = tags
                    item.embedding = embedding
                    db.commit()
                    logger.info("Enriched and embedded item %s successfully", item_id)

        await asyncio.to_thread(_persist_enrichment)
    except Exception as e:
        logger.error("Background enrichment failed for item %s: %s", item_id, e)
        def _persist_failed():
            with SessionLocal() as db:
                item = db.query(Item).filter(Item.id == item_id).first()
                if item:
                    item.enrichment_status = "failed"
                    db.commit()
        await asyncio.to_thread(_persist_failed)


async def process_ingestion(
    body: IngestRequest,
    source: str,
    user_id: str,
    db: Session,
    background_tasks: BackgroundTasks,
):
    if body.url:
        extracted_url = body.url.strip()
        content_type, _ = detect_content_type(extracted_url)
        if content_type == "note":
            content_type = "link"
    else:
        content_type, extracted_url = detect_content_type(body.content)

    meta = dict(body.metadata) if body.metadata else {}
    if body.title and "title" not in meta:
        meta["title"] = body.title
    if extracted_url and "url" not in meta:
        meta["url"] = extracted_url

    item = Item(
        user_id=user_id,
        kind=body.kind,
        context=body.context,
        content=body.content,
        original=body.original,
        source=source,
        meta=meta,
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
        body.content,
        content_type,
        extracted_url,
    )

    return IngestResponse(id=item.id, kind=item.kind)


@router.post("/ingest/extension", response_model=IngestResponse)
async def ingest_extension(
    body: IngestRequest,
    background_tasks: BackgroundTasks,
    x_extension_token: str | None = Header(default=None),
    x_user_id: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    if x_extension_token != settings.extension_token:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    uid = x_user_id or settings.default_user_id
    return await process_ingestion(body, "extension", uid, db, background_tasks)


@router.post("/ingest/bookmark", response_model=IngestResponse)
async def ingest_bookmark(
    body: IngestRequest,
    background_tasks: BackgroundTasks,
    x_extension_token: str | None = Header(default=None),
    x_user_id: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    if x_extension_token != settings.extension_token:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    uid = x_user_id or settings.default_user_id
    return await process_ingestion(body, "bookmark", uid, db, background_tasks)


@router.post("/ingest/esp32", response_model=IngestResponse)
async def ingest_esp32(
    body: IngestRequest,
    background_tasks: BackgroundTasks,
    x_esp32_token: str | None = Header(default=None),
    x_user_id: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    if x_esp32_token != settings.esp32_token:
        raise HTTPException(status_code=401, detail="Unauthorized")
    
    uid = x_user_id or settings.default_user_id
    return await process_ingestion(body, "esp32", uid, db, background_tasks)
