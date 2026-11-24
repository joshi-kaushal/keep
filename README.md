# keep

Personal memory & link capture service receiving data from **[Odyssey (WhatsApp bot)](https://github.com/joshi-kaushal/odyssey)**, a Chromium browser extension, bookmark exports, an ESP32 hardware device, and an interactive web dashboard. Every item is automatically enriched, auto-tagged with Gemini, and embedded into PostgreSQL via pgvector so you can search and ask questions over your saved notes with hybrid semantic RAG.

**Multi-tenant**: Every item belongs to a `user_id` (WhatsApp senders are resolved by phone number; browser extension and direct API ingestions use an `x-user-id` header). Retrieval is always strictly isolated to the caller's own records.

---

## Monorepo Layout

```
keep/
├── backend/                  # FastAPI + SQLAlchemy + pgvector microservice
│   ├── app/
│   │   ├── main.py          # FastAPI entrypoint, lifespan (extensions, DB tables), CORS
│   │   ├── config.py        # Settings management (pydantic-settings)
│   │   ├── schemas.py       # Pydantic request & response contracts
│   │   ├── db/
│   │   │   ├── models.py    # Item ORM model with HNSW vector & GIN trigram indexes
│   │   │   └── session.py   # SQLAlchemy engine & SessionLocal
│   │   ├── routers/
│   │   │   ├── webhook.py   # /webhook — Odyssey WhatsApp bot integration (/keep, /ai, /list, /help)
│   │   │   ├── ingest.py    # /ingest/* — browser extension, bookmark, ESP32 ingestion
│   │   │   └── items.py     # /items & /chat — CRUD, search/filtering, RAG assistant chat
│   │   └── services/
│   │       ├── enrichment.py # Content-type detection & URL scraping (YouTube, Instagram, Twitter, HTML)
│   │       └── rag.py       # Auto-tagging, 768-dim embeddings, hybrid RAG retrieval, synthesis
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── .env.example
│   ├── reset_db.py
│   ├── verify.py
│   └── README.md
├── extension/                # Browser Extension (Manifest V3, Vite + TypeScript + @crxjs)
│   ├── src/
│   │   ├── popup/           # Extension popup UI (tab capture, user description, quote context)
│   │   ├── background/      # Service worker for reliable background network ingestion
│   │   ├── lib/             # API client, config, types
│   │   └── manifest.json    # Manifest V3 configuration
│   ├── package.json
│   ├── vite.config.ts
│   └── README.md
├── web/                      # React 18 + Vite + TypeScript + Tailwind CSS Web Application
│   ├── src/
│   │   ├── components/      # Navbar, ItemsTable, TableFilters, Modals, ChatInterface
│   │   ├── lib/             # API client, configuration, types
│   │   └── App.tsx          # Dual view layout (Knowledge Base Table & Assistant Chat)
│   ├── Dockerfile           # Multi-stage production container (Vite build -> Nginx)
│   ├── nginx.conf           # SPA routing fallback
│   ├── package.json
│   ├── vite.config.ts
│   └── README.md
├── docker-compose.yml        # Orchestrates db (pgvector), pgadmin, api, and web app
└── README.md
```

---

## Stack

- **Backend:** Python 3.12, FastAPI, SQLAlchemy 2.0, psycopg2, Uvicorn
- **Database:** PostgreSQL 16 + **pgvector** (`pgvector/pgvector:pg16` image)
- **AI & RAG:**
  - Google Gemini Flash (`GEMINI_MODEL`, default: `gemini-2.5-flash`) for auto-tagging and conversational answer synthesis
  - Google Gemini Embeddings API (`gemini-embedding-001`) with direct HTTP calls forced to **768 dimensions** (to comply with pgvector's HNSW 2000-dimension limit)
- **Web App:** React 18, TypeScript, Vite, Tailwind CSS, Lucide icons, Nginx
- **Browser Extension:** Manifest V3, TypeScript, Vite, `@crxjs/vite-plugin`
- **Administration:** pgAdmin 4 for database inspection
- **Containerization:** Docker Compose

---

## Architecture

```mermaid
flowchart LR
    subgraph Sources
        WA["Odyssey / WhatsApp<br/>(/keep /ai /list /help)"]
        EXT["Browser Extension<br/>(Alt + S capture)"]
        BM["Bookmark export"]
        ESP["ESP32 device"]
        WEB["Web Dashboard<br/>(Knowledge Base & Chat)"]
    end

    API["FastAPI backend<br/>(port 3005)"]

    subgraph Pipeline["Save pipeline (Async Background)"]
        DETECT["detect_content_type()"]
        ENRICH["enrich_url()<br/>(oEmbed / page scrape, 5s)"]
        TAGS["generate_auto_tags()<br/>(Gemini Flash)"]
        EMBED["embed_snippet()<br/>(gemini-embedding-001, 768d)"]
    end

    subgraph Query["Query pipeline (/ai & /chat)"]
        QEMBED["Embed question (768d)"]
        VEC["pgvector cosine search<br/>similarity ≥ 0.75"]
        TRGM["pg_trgm keyword fallback"]
        LLM["Gemini conversational<br/>synthesis"]
    end

    PG[("PostgreSQL + pgvector<br/>items table")]

    WA -->|POST /webhook| API
    EXT -->|POST /ingest/extension| API
    BM -->|POST /ingest/bookmark| API
    ESP -->|POST /ingest/esp32| API
    WEB -->|POST /chat or /items| API

    API --> DETECT --> ENRICH --> TAGS --> EMBED --> PG
    API --> QEMBED --> VEC
    VEC -. no results .-> TRGM
    VEC --> LLM
    TRGM --> LLM
    LLM -->|reply via Odyssey /send| WA
    LLM -->|reply with sources| WEB
```

### Ingestion Flow (`/keep`, extension, bookmark, ESP32, web capture)

```mermaid
sequenceDiagram
    participant S as Source (WhatsApp / Extension / Web)
    participant A as Keep API
    participant BG as Background Task
    participant G as Gemini (Tags)
    participant E as Embedding API
    participant D as Postgres + pgvector

    S->>A: Submit content + auth header
    A->>A: Validate auth & resolve user_id
    A->>A: Detect content type & extract URL
    A->>D: INSERT item (immediate response)
    A-->>S: Return IngestResponse (id, kind)
    A-)BG: Dispatch background enrichment task
    BG->>BG: enrich_url() (oEmbed / scraping, 5s)
    BG->>G: generate_auto_tags()
    G-->>BG: 3–6 relevant tags
    BG->>E: embed_snippet(content + tags + enrichment)
    E-->>BG: 768-dim vector
    BG->>D: UPDATE item (tags, enrichment, embedding)
```

### Asking a Question (`/ai <query>` or Web Chat)

```mermaid
sequenceDiagram
    participant U as User (WhatsApp / Web Chat)
    participant A as Keep API
    participant D as Postgres + pgvector
    participant E as Embedding API
    participant L as Gemini Flash

    U->>A: Question: "Which cafe did Sarvesh recommend?"
    A->>A: Resolve user_id
    A->>E: Embed question (RETRIEVAL_QUERY, 768-dim)
    E-->>A: Query vector
    A->>D: Cosine similarity search (≥ 0.75, LIMIT 3)
    alt No vector hits
        A->>D: pg_trgm fuzzy keyword search on content + tags
    end
    D-->>A: Top matching items
    A->>L: Conversational synthesis prompt + item contexts
    L-->>A: Friendly grounded answer
    A-->>U: Return answer (+ source citations on web)
```

---

## Quick Start & Running

### 1. Full Stack (Docker Compose)

```bash
# 1. Configure environment
cp backend/.env.example backend/.env    # fill in GEMINI_API_KEY and EXTENSION_TOKEN
cp web/.env.example web/.env            # configure VITE_API_URL and VITE_EXTENSION_TOKEN

# 2. Build and launch all services
docker compose up --build
```

- **Web Dashboard:** [http://localhost:3000](http://localhost:3000)
- **API Documentation & Endpoints:** [http://localhost:3005](http://localhost:3005)
- **pgAdmin 4:** [http://localhost:5050](http://localhost:5050) (`admin@local` / `admin`)
- **Postgres Database:** `localhost:5432` (user: `keep`, pass: `keep`, db: `keep`)

### 2. Web App (Local Dev Mode)

```bash
cd web
npm install
npm run dev        # launches on http://localhost:5173
```

### 3. Browser Extension

```bash
cd extension
npm install
npm run build      # compiles extension into extension/dist/
```
- Open `chrome://extensions/` in Chrome/Brave/Edge.
- Enable **Developer mode** (top right).
- Click **Load unpacked** and select the `keep/extension/dist` folder.
- Press **`Alt + S`** on any webpage to save links and notes instantly.

---

## Key Endpoints

| Method | Path | Auth Header | Purpose |
|---|---|---|---|
| `GET` | `/health` | None | Service health check |
| `POST` | `/webhook` | `x-gateway-secret` | Odyssey WhatsApp bot (`/keep`, `/ai`, `/list`, `/help`, voice) |
| `POST` | `/ingest/extension` | `x-extension-token` | Browser extension note & link capture |
| `POST` | `/ingest/bookmark` | `x-extension-token` | Bookmark export ingestion |
| `POST` | `/ingest/esp32` | `x-esp32-token` | ESP32 hardware device ingestion |
| `GET` | `/items` | `x-extension-token` | Search, filter (by kind, source, type, tag), and paginate items |
| `GET` | `/items/{id}` | `x-extension-token` | Fetch single item details |
| `PATCH` | `/items/{id}` | `x-extension-token` | Update item content, URL, kind, or tags (triggers re-embedding) |
| `DELETE` | `/items/{id}` | `x-extension-token` | Delete item from database |
| `POST` | `/chat` | `x-extension-token` | Smart assistant chat (`/keep`, `/list`, and natural language RAG queries) |

All direct ingestion and items endpoints accept an optional `x-user-id` header (defaults to `DEFAULT_USER_ID`, e.g., `bottlerekt`). The `/webhook` endpoint automatically maps WhatsApp senders to `user_id` using their phone number.

### WhatsApp Commands (via Odyssey)

| Command | Action |
|---|---|
| `/keep <text or url>` | Save a note/link (enriched, tagged, embedded) |
| `/ai <question>` | Ask questions over your saved notes (hybrid semantic RAG) |
| `/list [n]` | List last `n` items (default 10, max 50) |
| `/help` | Display command help |

---

## Data Model (`items` table)

| Column | Type | Notes |
|---|---|---|
| `id` | `VARCHAR(36)` | UUID string primary key |
| `user_id` | `VARCHAR(64)` | Tenant owner identifier (indexed) |
| `kind` | `VARCHAR(16)` | `note` \| `link` \| `transcript` |
| `context` | `VARCHAR(16)` | `text` \| `audio` \| `link` |
| `content` | `TEXT` | Extracted content / note body |
| `original` | `TEXT` | Raw voice transcript (voice notes) |
| `source` | `VARCHAR(16)` | `whatsapp` \| `extension` \| `esp32` \| `bookmark` \| `web` |
| `meta` | `JSONB` | Additional metadata (title, page URL, headers) |
| `url` | `TEXT` | Extracted URL |
| `content_type` | `VARCHAR(16)` | `note` \| `youtube` \| `instagram` \| `twitter` \| `link` |
| `auto_tags` | `VARCHAR[]` | Auto-generated search tags via Gemini |
| `enriched_text` | `TEXT` | Scraped webpage text or oEmbed metadata |
| `enrichment_status` | `VARCHAR(16)` | `done` \| `skipped` \| `failed` |
| `embedding` | `Vector(768)` | 768-dimensional pgvector cosine embedding |
| `created_at` / `updated_at` | `TIMESTAMP` | Automatic server timestamps |

**Indexes:**
- HNSW cosine index on `embedding` (`vector_cosine_ops`, $m=16$, $ef\_construction=64$).
- GIN trigram index on `(content || ' ' || array_to_string(auto_tags, ' '))` for fallback fuzzy keyword search.
- B-tree indexes on `user_id`, `created_at`, `kind`, and `source`.

---

## Environment Variables

See `backend/.env.example` and `web/.env.example`:

| Variable | Service | Purpose |
|---|---|---|
| `DATABASE_URL` | Backend | PostgreSQL SQLAlchemy connection string |
| `PORT` | Backend | API server port (default `3005`) |
| `NOTES_WEBHOOK_SECRET` | Backend | Odyssey webhook authentication secret (`x-gateway-secret`) |
| `EXTENSION_TOKEN` | Backend | Shared token for extension and web app (`x-extension-token`) |
| `ESP32_TOKEN` | Backend | Authentication token for ESP32 hardware |
| `ODYSSEY_URL` / `ODYSSEY_API_KEY` | Backend | Egress destination for sending WhatsApp replies |
| `GEMINI_API_KEY` | Backend | Google Gemini API key for tags, embeddings, and chat |
| `GEMINI_MODEL` | Backend | Google Gemini chat model (default `gemini-2.5-flash`) |
| `DEFAULT_USER_ID` | Backend | Default tenant identifier when none is provided |
| `VITE_API_URL` | Web / Extension | Backend API base URL (`http://localhost:3005`) |
| `VITE_EXTENSION_TOKEN` | Web / Extension | Authentication token matching `EXTENSION_TOKEN` |
| `VITE_USER_ID` | Web / Extension | Tenant user ID (e.g., `bottlerekt`) |
