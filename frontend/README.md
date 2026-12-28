# Kanban Studio

This is the statically exported Kanban frontend. In the packaged app, FastAPI serves it at `/` and provides the board API.

## Run the Full App

From the project root, use Docker Compose:

```powershell
docker compose up --build
```

Open `http://localhost:8000`. See `../docs/LOCAL_SETUP.md` for local development and platform-specific startup instructions.

## Frontend Checks

Run from this directory after `npm ci`:

```bash
npm run test:unit
npm run lint
npm run build
npm run test:e2e
```

The Playwright configuration starts the FastAPI app and tests the integrated UI/API. Install backend dependencies first with `cd ../backend && uv sync --dev`.

To run Playwright against an already-running Docker app instead, set `PLAYWRIGHT_BASE_URL` to its URL before `npm run test:e2e`; this skips starting a separate local server.
