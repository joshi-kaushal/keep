# Keep Web Application

Modern visual dashboard and assistant interface for the **Keep** personal memory service.

## Features
- **Knowledge Base Table**: Interactive table to search, filter by kind/source/type/tags, paginate, edit content/tags/URLs, and delete items.
- **Smart Assistant Chat**: Conversational chat interface supporting bot commands (`/keep`, `/list`, `/ai`) and natural language RAG queries against pgvector embeddings with source citations.
- **Quick Capture**: Modal in navbar to quickly capture links or thoughts directly from the web browser.
- **Environment Configuration**: Matches browser extension credentials (`VITE_API_URL`, `VITE_EXTENSION_TOKEN`, `VITE_USER_ID`).

## Tech Stack
- React 18
- TypeScript
- Vite
- Tailwind CSS
- Lucide React
- Nginx (production container)

## Development
```bash
cp .env.example .env
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173).

## Production Build & Container
```bash
npm run build
# Or build via docker-compose at repo root:
docker compose build web
docker compose up -d web
```
Exposed on [http://localhost:3000](http://localhost:3000).
