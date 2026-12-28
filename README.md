# Spec-Driven Full-Stack Kanban MVP

A containerized, full-stack Kanban project management MVP built with **Next.js 16**, **FastAPI**, **SQLite**, and **Docker Compose**—engineered using a strict **10-stage spec-driven delivery workflow** (`PLAN.md`, `DATABASE.md`, and multi-layer `AGENTS.md` specifications) and verified by **30 automated unit, API, and browser end-to-end tests**.

> **Project Status:** Stages 1–7 complete (verified end-to-end in Docker) · Stages 8–10 planned next (OpenRouter LLM connectivity, validated structured-output board mutations, and AI Copilot sidebar).

---

## Why This Architecture Matters

Most AI-assisted prototypes look good in a demo but collapse in production—missing database constraints, silently dropping failed edits, and shipping with zero automated tests. This repository demonstrates a **production-disciplined engineering workflow**:

- **Spec-First & Gated Delivery:** Every feature is specified with explicit substeps, test commands, and acceptance criteria in [`docs/PLAN.md`](docs/PLAN.md) before code is written.
- **Schema-First Relational Design:** [`docs/DATABASE.md`](docs/DATABASE.md) and [`docs/database-schema.json`](docs/database-schema.json) model `users`, `boards`, `columns`, `cards`, `conversations`, and `messages` with foreign-key cascades and atomic ordering.
- **Failure-Safe UI State:** Mutations synchronize with FastAPI and SQLite; failed API writes trigger clear user alerts, restore prior board state cleanly, and keep edit/create forms open for retry without silent data loss.
- **Honest Security Boundaries:** Client-side demo sign-in (`user` / `password`) and `X-Username` request scoping are explicitly documented as a local MVP gate—never misrepresented as production authentication.

---

## System Architecture

```mermaid
flowchart LR
    U["Browser Client<br/>Next.js 16 · React 19 · TypeScript · dnd-kit"]
    API["FastAPI Backend<br/>Python · uv · Uvicorn<br/>REST Board API + Static Hosting"]
    DB[("SQLite Database<br/>backend/data/app.db<br/>Docker Persistent Volume")]
    AI["Stage 8–10 Milestone<br/>OpenRouter AI Service<br/>Validated Structured Output"]

    U -->|"Static Export served at /"| API
    U -->|"GET / PUT / POST / DELETE /api/board/*"| API
    API -->|"Parameterized SQL + FK Cascades"| DB
    API -.->|"Upcoming Stages 8–10"| AI
```

### Tech Stack
| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16 (App Router, Static Export), React 19, TypeScript, Tailwind CSS 4, `@dnd-kit` |
| **Backend** | FastAPI, Python, `uv`, Uvicorn, Parameterized SQLite |
| **Containerization** | Multi-stage `Dockerfile`, `docker-compose.yml` with named persistent volume (`app-data`) |
| **Testing** | Vitest + Testing Library (Unit), Pytest (API), Playwright (Dockerized E2E) |
| **Engineering Docs** | Root + scoped `AGENTS.md`, `docs/PLAN.md`, `docs/DATABASE.md`, `docs/database-schema.json` |

---

## Verified Test Matrix (30 Automated Tests)

| Test Suite | Framework | Count | What Is Verified |
|---|---|---:|---|
| **Frontend Unit Tests** | Vitest + Testing Library | **11** | Auth gate, board rendering, card/column operations, mocked API failure rollback & retry retention |
| **Backend API Tests** | Pytest + FastAPI TestClient | **10** | Auto DB creation/seeding, board reads, column rename, card create/edit/delete, moves (including empty columns), invalid IDs |
| **Browser E2E Tests** | Playwright against Docker | **9** | Sign-in/logout flows, drag-and-drop (including empty-column drop), persistence across page reloads & Compose container restarts |

---

## Quick Start (1-Command Docker Launch)

```bash
docker compose up --build
```

Then open **`http://127.0.0.1:8000`** in your browser and sign in with the local demo credentials:
- **Username:** `user`
- **Password:** `password`

Stop the container:
```bash
docker compose down
```

For platform-specific scripts (`scripts/start.ps1`, `scripts/start.sh`, `scripts/start.cmd`) and local development commands, see [`docs/LOCAL_SETUP.md`](docs/LOCAL_SETUP.md).

---

## Running the Test Suites

```bash
# Backend API tests
cd backend
uv sync --dev
uv run pytest -q

# Frontend unit tests, lint, and static build
cd ../frontend
npm ci
npm run test:unit
npm run lint
npm run build

# End-to-end Playwright tests against Docker
PLAYWRIGHT_BASE_URL=http://127.0.0.1:8000 npm run test:e2e
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/board` | Read the active user's board, columns, and ordered cards |
| `PUT` | `/api/board/columns/{column_id}` | Rename a board column |
| `POST` | `/api/board/cards` | Create a new card |
| `PUT` | `/api/board/cards/{card_id}` | Edit card details |
| `PUT` | `/api/board/cards/{card_id}/move` | Atomically reorder or move a card across columns |
| `DELETE` | `/api/board/cards/{card_id}` | Delete a card |

Interactive OpenAPI documentation is available at `/docs` while the server is running.

---

## Staged Delivery Roadmap (7 / 10 Complete)

- [x] **Part 1:** Architecture planning & agent/developer guidance (`AGENTS.md`, `PLAN.md`)
- [x] **Part 2:** Multi-stage Docker scaffolding, FastAPI + `uv` setup, SQLite bootstrap & OS scripts
- [x] **Part 3:** Next.js 16 static export integrated with FastAPI + unit & Playwright E2E coverage
- [x] **Part 4:** Client-side demo sign-in gate & logout flow
- [x] **Part 5:** Relational database schema modeling (`DATABASE.md`, `database-schema.json`)
- [x] **Part 6:** FastAPI board CRUD/move endpoints & SQLite persistence
- [x] **Part 7:** Full frontend-backend integration, optimistic rollback & Docker restart persistence
- [ ] **Part 8:** OpenRouter LLM connectivity & backend AI service abstraction
- [ ] **Part 9:** Board-aware structured-output AI responses with strict schema validation
- [ ] **Part 10:** Live AI Copilot sidebar with real-time validated board updates

---

## Repository Layout

```text
pm/
├── backend/              # FastAPI API, SQLite persistence, Pytest suite, uv lockfile
├── frontend/             # Next.js 16 Kanban UI, Vitest unit tests, Playwright E2E tests
├── docs/                 # PLAN.md, DATABASE.md, database-schema.json, LOCAL_SETUP.md
├── scripts/              # Cross-platform start/stop scripts (Windows, macOS, Linux)
├── AGENTS.md             # Root architectural & delivery contract
├── Dockerfile            # Multi-stage Node + Python production container build
└── docker-compose.yml    # Local deployment with persistent SQLite volume
```

> **Security Note:** Do not commit `.env` files or secrets. The current `user`/`password` login is an intentional Stage-4 local MVP UI gate and does not enforce multi-user API authentication.
