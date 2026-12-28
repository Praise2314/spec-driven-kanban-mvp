# Project Management MVP Plan

## Delivery Rules

- Work in stages. No stage starts until the user approves the previous stage.
- Each stage ends with a concise summary, test evidence, and an approval request.
- Approval is recorded only when the user explicitly approves; questions or unrelated follow-ups do not count as stage approval.
- Keep the implementation simple and use the project's latest established library conventions.
- Use the existing frontend demo and project instructions as the starting point.
- Record test commands and success criteria for every stage.

## Approval Ledger

- Parts 1-6: approved by the user.
- Part 7: implementation is in progress/review; approval is pending.
- Parts 8-10: not started.

## Part 1: Plan

### Substeps
- [x] Review project and frontend guidance.
- [x] Document the existing frontend demo and test setup.
- [x] Create the frontend `AGENTS.md`.
- [x] Enrich this plan with implementation checklists, tests, and success criteria.
- [x] Present the complete plan and obtain approval.

### Tests
- No application tests are required for documentation-only edits.
- Verify that `docs/PLAN.md` and `frontend/AGENTS.md` exist and contain the complete stage plan.

### Success Criteria
- Every implementation stage has substeps, tests, commands, and success criteria.
- The frontend code and test conventions are documented.
- The user approves before Part 2 begins.

## Part 2: Scaffolding

### Substeps
- [x] Add Docker configuration and a minimal Docker build context.
- [x] Create the FastAPI backend package and application entry point.
- [x] Add `uv` dependency setup for the backend.
- [x] Add SQLite initialization, with no board data or schema beyond the required base setup.
- [x] Serve an example static HTML page at `/`.
- [x] Add a minimal example API endpoint.
- [x] Add Mac, Windows, and Linux start and stop scripts in `scripts/`.
- [x] Document required environment variables and local run commands.

### Tests
- [x] Docker image build completed; the local `pm-app:latest` image is present.
- [x] Verify container startup and stop through Compose.
- [x] Request `/` and confirm the example HTML page loads (during the scaffolding stage).
- [x] Request the example API route and confirm a successful JSON response.

### Success Criteria
- The app starts locally in Docker using a project script.
- `/` serves static HTML.
- An API call succeeds.
- Start and stop scripts work for their target platforms or have documented platform-specific prerequisites.

## Part 3: Add in Frontend

### Substeps
- [x] Configure Next.js for static export.
- [x] Update FastAPI to serve the generated static site.
- [x] Serve the existing Kanban demo at `/`.
- [x] Preserve column renaming, card creation/removal, and drag-and-drop behavior.
- [x] Expand unit tests for component behavior and board movement helpers.
- [x] Expand integration and browser tests for the rendered board.

### Tests
- [x] Frontend unit tests passed (6 tests at this stage; later extended).
- [x] Frontend lint and static build passed.
- [x] Playwright end-to-end tests passed (3 tests at this stage; later extended).
- [x] Build and run the Docker image, then load `/` in a browser.

### Success Criteria
- The static Next.js build is packaged and served by FastAPI.
- All five demo columns render.
- Existing column, card, and drag-and-drop behavior passes automated tests.

## Part 4: Add in a Fake User Sign-In Experience

### Substeps
- [x] Add a login route or modal at `/`.
- [x] Require username `user` and password `password`.
- [x] Prevent signed-out users from viewing the board.
- [x] Keep the sign-in state in the browser for the local MVP.
- [x] Add a logout action.
- [x] Add validation for missing or incorrect credentials.

### Tests
- [x] Unit test credential validation and logged-in/logged-out rendering (2 focused tests).
- [x] Playwright test unauthenticated access, successful sign-in, invalid credentials, and logout.

### Success Criteria
- Unauthenticated users see sign-in instead of the board.
- The dummy credentials unlock the board.
- Incorrect credentials are rejected.
- Logout returns the user to sign-in.

## Part 5: Database Modeling

### Substeps
- [x] Define users, boards, columns, cards, and conversation entities in a proposed schema.
- [x] Choose IDs, required fields, ordering fields, and foreign-key relationships.
- [x] Define future-safe behavior for one board per MVP user.
- [x] Save the proposed schema as JSON in `docs/`.
- [x] Document the SQLite approach and migration strategy.
- [x] Present the schema and document the user's approval.

### Tests
- [x] Validate the JSON schema document parses.
- [x] Review the proposed entities and relationships against the database documentation.

### Success Criteria
- The schema supports multiple users while enforcing one board per user in the MVP.
- The JSON schema, documentation, and implementation plan agree.
- The user approves the database model before backend implementation begins.

## Part 6: Backend

### Substeps
- [x] Implement the approved SQLite schema.
- [x] Create the database and default board data if they do not exist.
- [x] Add routes to read the signed-in user's board.
- [x] Add routes to rename columns and create, edit, move, and delete cards.
- [x] Seed the fixed demo user and scope route queries by `X-Username` (this is not authentication).
- [x] Add clear validation and HTTP error responses.

### Tests
- [x] FastAPI API tests cover board reads, renaming, create/edit/delete, card moves, and invalid IDs (9 passed).
- [x] Test database creation when missing.
- [ ] Test persistence across application restarts.
- [x] Test invalid IDs.
- [ ] Test isolation between authenticated users; API authentication is not implemented.

### Success Criteria
- The database is created automatically when missing.
- Board reads and mutations work through documented API routes.
- The approved board operations persist correctly.
- Backend tests pass.

## Part 7: Frontend + Backend

### Substeps
- [x] Replace demo in-memory state with board API reads and mutations.
- [x] Add loading and failure states for board requests.
- [x] Synchronize drag-and-drop, renaming, creation, editing, and deletion with the API.
- [x] Handle mutation request failures without silently losing or misrepresenting changes.
- [x] Update unit, integration, and browser tests for API-backed behavior.

### Tests
- [x] Frontend unit tests with mocked API responses and mutation failure coverage: `npm run test:unit` (11 passed).
- [x] FastAPI API tests: `uv run pytest -q` from `backend/` (10 passed, including move into empty column).
- [x] Frontend lint and static build: `npm run lint` and `npm run build`.
- [x] Playwright tests against Docker: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:18000 npm run test:e2e` (9 passed, including an empty-column drop).
- [x] Verify card persistence across a page reload in Playwright.
- [x] Verify UI behavior after API mutation failures (alert, rollback, and retained create form).
- [x] Verify board data persists across a Compose container restart.

### Success Criteria
- Board changes persist after reload and container restart.
- UI state matches the backend response.
- Existing board interactions remain usable.
- API failure states do not silently lose or misrepresent data.

### Current Status

Core API-backed board interactions, mutation failure recovery, reload persistence, Docker build, Docker startup/stop, Compose-container browser tests, and database persistence across container restart are complete. Part 7 is awaiting explicit user approval. Do not start Part 8 until the user approves Part 7.

## Part 8: AI Connectivity

### Substeps
- [ ] Add OpenRouter configuration using `OPENAI_API_KEY`.
- [ ] Add the approved model `openai/gpt-6.1-terra`.
- [ ] Add a backend AI service abstraction.
- [ ] Add a simple connectivity endpoint or internal test path.
- [ ] Keep secrets in the project-root `.env` and out of source control.

### Tests
- Unit test request construction and response parsing.
- Add a controlled connectivity test for a `2+2` prompt.
- Test missing-key and provider-error handling.

### Success Criteria
- The backend receives `4` or an equivalent correct answer in the connectivity test.
- The key is read from environment configuration.
- Provider errors return clear non-secret diagnostics.

## Part 9: Board-Aware AI Responses

### Substeps
- [ ] Send the current board JSON with every AI request.
- [ ] Include the user's question and conversation history.
- [ ] Define a structured response containing an assistant message and optional board update.
- [ ] Validate AI output before applying any board mutation.
- [ ] Apply supported create, edit, move, and delete operations safely.
- [ ] Persist conversation history for the current MVP user.

### Tests
- Unit test structured-output parsing and board-update validation.
- Test requests with no update and with each supported update type.
- Test stale IDs, invalid column IDs, and malformed AI output.
- Test that conversation history is included in API calls.

### Success Criteria
- AI returns a structured assistant response.
- Optional board updates are validated before persistence.
- Invalid updates do not corrupt the board.
- Conversation history is available across requests.

## Part 10: AI Sidebar

### Substeps
- [ ] Add a sidebar chat layout to the frontend.
- [ ] Add message entry, submit, loading, and error states.
- [ ] Display assistant responses and conversation history.
- [ ] Send board context and user questions through the backend.
- [ ] Apply an AI-approved board update and refresh the board automatically.
- [ ] Preserve the visual style and responsive layout.

### Tests
- Unit test sidebar rendering and chat interactions.
- Integration test chat requests and board refresh behavior.
- Playwright test message submission and an AI-triggered board update.
- Test the UI with loading, provider errors, and malformed updates.

### Success Criteria
- The sidebar supports complete local chat interaction.
- AI board updates appear in the board without a manual reload.
- The user can continue the conversation and receive board-aware responses.
- Responsive layout and existing board interactions remain usable.
