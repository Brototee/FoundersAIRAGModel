# FoundersAI RAG Console

This frontend is now a single-purpose console for sending natural-language queries to the **FoundersAIRAGModel** FastAPI backend and viewing the generated response. The interface has only two text areas:

1. **Query Box** – accepts the founder/startup question you want to run against the vector store.
2. **Model Output Box** – displays the response returned by the `/query` endpoint, plus optional context snippets.

All data persistence (PDF ingestion, embeddings, database work) is handled entirely by the backend. Upload or manage PDFs via the backend’s Swagger UI, then ask questions here.

## Prerequisites

- Node.js 18+
- FoundersAIRAGModel backend running (for example on `http://127.0.0.1:8000`).

## Environment setup

Create a `.env` file in this directory and point the frontend at your running backend:

```
VITE_API_BASE_URL=http://127.0.0.1:8000
```

If the variable is omitted, the UI falls back to `http://127.0.0.1:8000`.

## Run locally

```bash
npm install
npm run dev
```

Open the printed localhost URL (default `http://localhost:5173`). You should see two text boxes: type a query on the left, click **Run Query**, and the response will appear on the right. The status bar under the output shows which engine answered (lightweight RAG, multi-hop, etc.) and how long it took.

## Typical workflow

1. Start the FoundersAIRAGModel backend (`docker compose up --build` or `uvicorn app.main:app --reload`).
2. Visit the backend Swagger UI at `http://<backend-host>/docs` and use `/ingest-pdfs` to add documents.
3. Launch this frontend and submit questions. Each request POSTs `{ "query": "..." }` to `/query`; no database writes occur from the UI.

Because there is no authentication or assessment form anymore, you can embed or deploy this frontend wherever you need a lightweight view into the RAG responses.
