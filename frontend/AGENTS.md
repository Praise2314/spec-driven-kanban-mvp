# Frontend Guidance

## Purpose and Stack

The frontend is a Next.js 16 App Router application using React 19, TypeScript, Tailwind CSS 4, and dnd-kit. It statically exports a client-side Kanban app; FastAPI serves the generated files.

## Layout

- `src/app/page.tsx` renders `AuthGate`.
- `src/components/AuthGate.tsx` provides the demo sign-in and logout experience.
- `src/components/KanbanBoard.tsx` loads the board from `/api/board` and sends board changes to FastAPI.
- `src/components/KanbanColumn.tsx`, `KanbanCard.tsx`, `KanbanCardPreview.tsx`, and `NewCardForm.tsx` render and edit board content.
- `src/lib/kanban.ts` defines board types, demo fixture data, and card movement helpers.
- `src/test/setup.ts` installs a stateful mocked API for Vitest.
- `tests/kanban.spec.ts` contains Playwright browser tests against the integrated FastAPI app.

## Current Behavior and Limitations

- The sign-in credentials are `user` / `password`; the browser stores a session flag in `sessionStorage`.
- This sign-in is only a UI gate. It does not authenticate API requests.
- Board reads, column renaming, card create/edit/delete, and movement use the backend API.
- Empty columns expose an explicit droppable placeholder, which maps to the destination column for the board move API.
- Board state persists in SQLite, not in frontend memory alone.
- Board loading errors are shown with a reload retry.
- Mutation request failures show an alert and restore the previous board state. Failed create/edit forms stay open so the user can retry.
- AI chat is not implemented yet.

## Commands

Run from `frontend/`:

- `npm ci`
- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run test:unit`
- `npm run test:e2e`

The end-to-end runner starts FastAPI from `../backend` and expects the backend dependencies to be installed with `uv sync --dev`.

## Conventions

- Keep components small and use TypeScript types from `src/lib/kanban.ts`.
- Preserve the existing color variables and responsive visual style.
- Test user-visible behavior with Testing Library and Playwright.
- Do not add authentication, AI, or other features before their planned approval stage.
