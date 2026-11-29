# keep — AGENTS.md

## Project Overview
Personal memory & link capture service receiving data from Odyssey (WhatsApp), browser extension, bookmark export, and ESP32. Stores everything in PostgreSQL via SQLAlchemy with pgvector embeddings and hybrid RAG search.

## Monorepo Layout
```
keep/
├── backend/                  # FastAPI + SQLAlchemy + pgvector microservice
│   ├── app/
│   │   ├── main.py          # FastAPI entrypoint, lifespan, CORSMiddleware
│   │   ├── config.py        # Settings (pydantic-settings)
│   │   ├── schemas.py       # Pydantic models (ItemOut, IngestRequest, IngestResponse)
│   │   ├── db/
│   │   │   ├── models.py    # SQLAlchemy ORM (Item table with pgvector/trgm indexes)
│   │   │   └── session.py   # engine + SessionLocal + get_db dependency
│   │   ├── routers/
│   │   │   ├── webhook.py   # /webhook — Odyssey integration (asynchronous background tasks)
│   │   │   └── ingest.py    # /ingest/* — extension/bookmark/ESP32 ingestion (background tasks)
│   │   └── services/
│   │       ├── enrichment.py # Content-type detection & URL scraping
│   │       └── rag.py       # Auto-tagging, 768-dim embeddings, hybrid RAG retrieval
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── .env.example
│   └── reset_db.py
├── extension/                # Browser Extension (Manifest V3, Vite + TypeScript + @crxjs)
│   ├── src/
│   │   ├── popup/           # Extension popup UI (tab capture, required description, shortcut)
│   │   ├── options/         # Settings page (API URL, token, user ID)
│   │   ├── background/      # Service worker for reliable background network ingestion
│   │   ├── lib/             # API client, Chrome storage, types
│   │   └── manifest.json    # Manifest V3 configuration
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── web/                      # React 18 + Vite + TypeScript + Tailwind CSS Web Application
│   ├── src/
│   │   ├── components/      # UI components (Navbar, ItemsTable, Filters, Modals, Chat)
│   │   ├── lib/             # API client, config (.env), types
│   │   └── App.tsx          # Dual view layout (Knowledge Base & Assistant Chat)
│   ├── Dockerfile           # Multi-stage container (build -> Nginx)
│   ├── nginx.conf           # SPA fallback routing
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── docker-compose.yml        # Orchestrates db (pgvector), pgadmin, backend api, and web app
└── README.md
```

## Stack
- Backend: Python 3.12 + FastAPI + Uvicorn
- Database: PostgreSQL 16 (`pgvector/pgvector:pg16` image, SQLAlchemy 2.0 + psycopg2)
- Web App: React 18, TypeScript, Vite, Tailwind CSS, Lucide icons, Nginx
- Extension: Manifest V3, TypeScript, Vite, `@crxjs/vite-plugin`
- Administration: pgAdmin 4 for DB inspection

## Run Commands
```bash
# 1. Backend, DB & Web Services (Full Stack)
cp backend/.env.example backend/.env    # configure GEMINI_API_KEY and EXTENSION_TOKEN
cp web/.env.example web/.env            # configure VITE_API_URL and VITE_EXTENSION_TOKEN
docker compose up --build

# 2. Web App (Local Dev Mode)
cd web
npm install
npm run dev        # launches on http://localhost:5173

# 3. Browser Extension
cd extension
npm install
npm run build      # generates compiled extension in extension/dist/
# Load unpacked into Chrome/Brave/Edge via chrome://extensions
```
- Web App: http://localhost:3000 (Docker) or http://localhost:5173 (Vite dev)
- API: http://localhost:3005
- pgAdmin: http://localhost:5050 (admin@local / admin)
- Postgres: localhost:5432 (user: `keep`, pass: `keep`, db: `keep`)

## Key Endpoints
| Method | Path | Auth Header | Purpose |
|--------|------|-------------|---------|
| GET | `/health` | none | health check |
| POST | `/webhook` | `x-gateway-secret` | Odyssey webhook (`/keep`, `/help`, `/list`, voice) |
| POST | `/ingest/extension` | `x-extension-token` | browser extension link/note capture |
| POST | `/ingest/bookmark` | `x-extension-token` | bookmark export |
| POST | `/ingest/esp32` | `x-esp32-token` | ESP32 device |
| GET | `/items` | `x-extension-token` | Search, filter, paginate stored items |
| GET | `/items/{id}` | `x-extension-token` | Retrieve single item details |
| PATCH | `/items/{id}` | `x-extension-token` | Update item content, url, kind, tags (re-embeds) |
| DELETE | `/items/{id}` | `x-extension-token` | Delete item from database |
| POST | `/chat` | `x-extension-token` | Smart assistant chat (/keep, /list, /ai RAG queries) |

## Database Model (Item)
- `kind`: 'note' | 'link' | 'transcript' (check constraint)
- `context`: 'text' | 'audio' | 'link' (check constraint)
- `source`: 'whatsapp' | 'extension' | 'esp32' | 'bookmark' (check constraint)
- `content`: useful text (user note + quote + URL)
- `url`: target link URL
- `content_type`: 'note' | 'youtube' | 'instagram' | 'twitter' | 'link'
- `auto_tags`: array of tags generated via Gemini
- `enriched_text`: scraped webpage context / YouTube oEmbed metadata
- `enrichment_status`: 'done' | 'skipped' | 'failed'
- `embedding`: 768-dimensional pgvector cosine embedding
- `original`: raw Marathi transcript (voice only)
- `meta`: JSONB, default `{}`

## Auth Notes
- Webhook: `x-gateway-secret` must match `NOTES_WEBHOOK_SECRET`
- Extension/Bookmark: `x-extension-token` must match `EXTENSION_TOKEN`
- ESP32: `x-esp32-token` must match `ESP32_TOKEN`
- Multi-tenancy: Optional `x-user-id` header isolates records per user (defaults to `bottlerekt`).
