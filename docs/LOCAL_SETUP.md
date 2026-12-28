# Local Setup

## Requirements

- Docker with Docker Compose
- An `.env` file in the project root; Compose reads it for future API configuration

The Compose file requires the `.env` file to exist. Do not commit or share its contents.

## Run with Docker

From the project root:

```powershell
docker compose up --build
```

Or use the start scripts:

- macOS or Linux: `./scripts/start.sh`
- Windows PowerShell: `.\scripts\start.ps1`
- Windows Command Prompt: `scripts\start.cmd`

Open `http://localhost:8000`. The API docs are at `http://localhost:8000/docs`; the board API is at `http://localhost:8000/api/board`.

To start in the background, use the platform start script, then check status with `docker compose ps` and logs with `docker compose logs --tail=80 app`.

## Stop

Run from the project root:

- `docker compose down`
- macOS or Linux: `./scripts/stop.sh`
- Windows PowerShell: `.\scripts\stop.ps1`
- Windows Command Prompt: `scripts\stop.cmd`

The database is stored in the Compose `app-data` volume and survives a normal `docker compose down`.

## Local Development

Install backend dependencies from `backend/` with `uv sync --dev`. Run `uv run uvicorn app.main:app --reload` from `backend/`; it serves the current contents of `backend/static/`.

To rebuild the static frontend, run `npm ci` and `npm run build` in `frontend/`, then copy the generated `frontend/out/` contents into `backend/static/`. For the complete Docker build, Compose runs that frontend build in the Dockerfile automatically.
