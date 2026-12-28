# Project Management MVP

## Current State

This project is a local Project Management MVP with a statically exported Next.js Kanban frontend, a FastAPI backend, and a SQLite database. Docker Compose packages the app and persists database data in a named volume.

The frontend currently has a demo sign-in (`user` / `password`), a five-column board, and card/column operations backed by the API. The AI chat and OpenRouter integration are not implemented yet.

## Architecture

- `frontend/`: Next.js App Router application, statically exported to `frontend/out/`.
- `backend/`: FastAPI app, board API, SQLite initialization, and static site hosting.
- `Dockerfile`: multi-stage frontend build followed by the Python runtime image.
- `docker-compose.yml`: publishes the app on port 8000 and persists `backend/data/`.
- `scripts/`: start/stop helpers for macOS/Linux and Windows.
- `docs/`: plan, database schema, and local setup documentation.

## Run and Test

From the project root:

- Docker: `docker compose up --build`
- Stop Docker: `docker compose down`
- Backend tests: `cd backend; uv sync --dev; uv run pytest -q`
- Frontend tests: run `npm ci`, `npm run test:unit`, `npm run lint`, `npm run build`, and `npm run test:e2e` from `frontend/`. The E2E command also needs backend dependencies installed.

See `docs/LOCAL_SETUP.md` for platform-specific commands and the browser/API URLs.

## Delivery Rules

- Follow `docs/PLAN.md` and wait for user approval at each stage gate before starting the next stage.
- Keep changes focused, simple, and consistent with existing patterns.
- Add or update tests for behavior changed.
- Never commit `.env` values, credentials, or other secrets.
- Treat the current client-side sign-in as a local demo gate, not security. The API does not yet authenticate requests.
- Update relevant documentation when implementation changes.
