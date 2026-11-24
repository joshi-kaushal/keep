# Keep — Backend API Service

FastAPI microservice powering the **Keep** personal memory and link capture system. Handles ingestion from multiple sources (WhatsApp, browser extension, bookmark export, ESP32, web dashboard), URL enrichment, Gemini auto-tagging, pgvector hybrid RAG search, item management, and assistant chat.

---

## Tech Stack
- **Framework:** Python 3.12 + FastAPI + Uvicorn
- **Database:** PostgreSQL 16 + pgvector (`pgvector/pgvector:pg16` image)
- **ORM / Migrations:** SQLAlchemy 2.0 + psycopg2
- **AI / Embeddings:**
  - Google Gemini (`GEMINI_MODEL`, default: `gemini-2.5-flash`) for auto-tagging and conversational answer synthesis
  - Google Gemini Embeddings API (`gemini-embedding-001`) with direct HTTP calls forced to **768 dimensions** (to comply with pgvector's HNSW 2000-dimension limit)
- **Scraping & Enrichment:** `httpx`, `BeautifulSoup4`, YouTube oEmbed

---

## Directory Structure

```
backend/
├── app/
│   ├── main.py               # FastAPI entrypoint, lifespan (extensions, DB tables), CORS
│   ├── config.py             # Settings management (pydantic-settings)
│   ├── schemas.py            # Pydantic request & response models
│   ├── db/
│   │   ├── session.py        # SQLAlchemy engine, SessionLocal, get_db dependency
│   │   └── models.py         # Item ORM model with HNSW vector & GIN trigram indexes
│   ├── routers/
│   │   ├── webhook.py        # /webhook — Odyssey WhatsApp bot integration (/keep, /ai, /list, /help)
│   │   ├── ingest.py         # /ingest/* — extension, bookmark, ESP32 ingestion
│   │   └── items.py          # /items & /chat — CRUD, pagination, filtering, RAG chat assistant
│   └── services/
│       ├── enrichment.py     # Content-type detection & URL scraping (YouTube, Instagram, Twitter, HTML)
│       └── rag.py           # Auto-tagging, 768-dim embeddings, vector + trigram search, answer synthesis
├── Dockerfile                # Container definition
├── requirements.txt          # Python dependencies
├── .env.example              # Environment variables template
├── reset_db.py               # Utility script to drop and recreate database tables
├── verify.py                 # End-to-end RAG verification test
└── README.md
```

---

## Key Endpoints

| Method | Path | Auth Header | Description |
|---|---|---|---|
| `GET` | `/health` | None | Service health check |
| `POST` | `/webhook` | `x-gateway-secret` | Odyssey WhatsApp gateway webhook (`/keep`, `/ai`, `/list`, `/help`, voice) |
| `POST` | `/ingest/extension` | `x-extension-token` | Browser extension note & link ingestion |
| `POST` | `/ingest/bookmark` | `x-extension-token` | Bookmark export ingestion |
| `POST` | `/ingest/esp32` | `x-esp32-token` | ESP32 hardware device ingestion |
| `GET` | `/items` | `x-extension-token` | Search, filter (by kind, source, type, tag), and paginate items |
| `GET` | `/items/{id}` | `x-extension-token` | Fetch single item details |
| `PATCH` | `/items/{id}` | `x-extension-token` | Update item content, URL, kind, or tags (triggers re-embedding) |
| `DELETE` | `/items/{id}` | `x-extension-token` | Delete an item |
| `POST` | `/chat` | `x-extension-token` | Conversational assistant endpoint supporting `/keep`, `/list`, and natural language RAG queries with sources |

> **Multi-Tenancy:** Direct requests accept an optional `x-user-id` header (defaults to `DEFAULT_USER_ID`, e.g., `bottlerekt`). The `/webhook` endpoint automatically maps WhatsApp senders to `user_id` using their phone number. All queries and item operations are strictly scoped to the authenticated tenant.

---

## Data Pipeline & RAG Flow

### 1. Ingestion & Asynchronous Enrichment
When an item is submitted via `/webhook` or `/ingest/*`:
1. The record is validated and immediately persisted to PostgreSQL with initial metadata to keep API response times minimal.
2. A FastAPI `BackgroundTask` is dispatched to:
   - Detect content type (`note`, `youtube`, `instagram`, `twitter`, `link`).
   - Scrape webpage context or query YouTube oEmbed (5-second timeout).
   - Generate 3–6 auto-tags via Gemini.
   - Generate a 768-dimensional embedding vector combining note content, tags, and enriched text.
   - Update the database record with the enrichment status and embedding.

### 2. Hybrid Retrieval & Conversational Synthesis (`/ai` & `/chat`)
When a natural language query is submitted:
1. The question is embedded using Gemini Embeddings API (`RETRIEVAL_QUERY`, 768-dim).
2. **Vector Search:** pgvector runs a cosine similarity query (`embedding <=> query_vec < 0.25`, meaning similarity $\ge 0.75$) scoped to the user's records.
3. **Keyword Fallback:** If cosine search returns no results, PostgreSQL `pg_trgm` performs fuzzy trigram matching across `content` and `auto_tags`.
4. **Synthesis:** Top matching context blocks are passed to Gemini with a conversational persona to generate a clear, friendly 1–2 sentence answer.

---

## Configuration (`.env`)

Copy `backend/.env.example` to `backend/.env` and update the values:

```env
DATABASE_URL=postgresql+psycopg2://keep:keep@localhost:5432/keep
PORT=3005

# Auth Tokens
NOTES_WEBHOOK_SECRET=your_gateway_secret_here
EXTENSION_TOKEN=your_extension_token_here
ESP32_TOKEN=your_esp32_token_here

# Egress back to Odyssey (WhatsApp)
ODYSSEY_URL=http://localhost:3000
ODYSSEY_API_KEY=your_odyssey_api_key_here

# Google Gemini API
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# Tenant Isolation
DEFAULT_USER_ID=bottlerekt
```

---

## Running Locally

### Via Docker Compose (Recommended)
From the repository root:
```bash
docker compose up --build api
```

### Direct Python Execution
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 3005 --reload
```

---

## Testing & Verification

- **End-to-End Verification:**
  ```bash
  python backend/verify.py
  ```
  Tests note creation, vector search, fallback matching, and AI synthesis response formatting.

- **Items & Chat API Test:**
  ```bash
  python backend/test_items_api.py
  ```
  Verifies CRUD operations, filtering, pagination, and assistant chat interactions.
