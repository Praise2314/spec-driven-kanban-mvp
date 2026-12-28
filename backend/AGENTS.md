# Backend Guidance

## Purpose and Stack

The backend is a FastAPI application using Python, `uv`, SQLite, and Uvicorn. It serves the statically exported Next.js site from `backend/static/` and exposes the board API.

## Layout

- `app/main.py`: application setup, SQLite schema/seed initialization, API routes, and static hosting.
- `static/`: generated frontend files. Docker builds copy `frontend/out/` here; do not hand-edit generated files.
- `tests/test_main.py`: API and SQLite tests.
- `pyproject.toml` / `uv.lock`: backend dependencies and lockfile.
- `data/app.db`: local database by default; Docker stores it in the `app-data` named volume.

## Database

`DATABASE_PATH` may override the default `backend/data/app.db`. Startup creates tables and seeds the demo `user` and board when missing. SQLite foreign-key checks are enabled for connections. The approved proposed schema is in `docs/database-schema.json`; its implementation lives in `app/main.py`.

The current schema is initialized in code with `CREATE TABLE IF NOT EXISTS`; numbered migrations have not been implemented.

## API

- `GET /api/health`
- `GET /api/board`
- `PUT /api/board/columns/{column_id}`
- `POST /api/board/cards`
- `PUT /api/board/cards/{card_id}`
- `PUT /api/board/cards/{card_id}/move`
- `DELETE /api/board/cards/{card_id}`

Requests currently use the `X-Username` header, defaulting to `user`. This is not authentication: the dummy frontend sign-in is client-side only, and the API is currently reachable without proving a login. Do not describe this MVP as access-controlled.

## Commands

From `backend/`:

- `uv sync --dev`
- `uv run pytest -q`
- `uv run uvicorn app.main:app --reload`

FastAPI's interactive API documentation is available at `/docs` while the server is running.

## Changes and Tests

- Use parameterized SQL statements.
- Validate that cards and columns belong to the requested user's board.
- Keep moves and ordering updates consistent with the unique `(columnId, position)` constraint.
- Add focused tests in `tests/test_main.py` for route behavior, invalid inputs, and persistence.
- Avoid adding API authentication or AI integration ahead of its approved plan stage.
