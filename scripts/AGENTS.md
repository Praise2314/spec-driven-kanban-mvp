# Script Guidance

This folder contains container lifecycle helpers:

- `start.sh` / `stop.sh` for macOS and Linux
- `start.ps1` / `stop.ps1` for Windows PowerShell
- `start.cmd` / `stop.cmd` for Windows Command Prompt

The start scripts run `docker compose up --build -d` from the project root. Stop scripts run `docker compose down`. Docker Desktop or Docker Engine with Compose is required.

Keep the scripts thin wrappers around Compose. Do not put credentials in scripts; Compose reads the root `.env` file.
