import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.db.models import Base
from app.db.session import engine
from app.routers import webhook, ingest, items

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    with engine.begin() as conn:
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector;"))
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS pg_trgm;"))
        # Ensure 'web' is supported in chk_source constraint
        conn.execute(text("ALTER TABLE items DROP CONSTRAINT IF EXISTS chk_source;"))
        conn.execute(text("ALTER TABLE items ADD CONSTRAINT chk_source CHECK (source IN ('whatsapp', 'extension', 'esp32', 'bookmark', 'web'));"))
    Base.metadata.create_all(bind=engine)
    logger.info("Database schema ensured.")
    yield


app = FastAPI(title="keep", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


app.include_router(webhook.router)
app.include_router(ingest.router)
app.include_router(items.router)
