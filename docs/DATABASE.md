# Database Approach

## Storage

SQLite is the local database for the MVP. The backend creates the database file if it is missing and stores it under `backend/data/app.db` by default. Docker may mount that directory as persistent volume storage.

The proposed structure is recorded in `database-schema.json`.

## Entities

- `users` stores future multi-user identities. The MVP creates only the dummy `user` identity.
- `boards` stores one board per user. The unique `userId` constraint represents the MVP limit.
- `columns` stores each board column and display position.
- `cards` stores card content and display position within a column.
- `conversations` stores AI chat sessions for a board.
- `messages` stores ordered user and assistant chat content.

## Relationships

User deletion cascades to boards and conversations. Board deletion cascades to columns, cards, and conversations. Column deletion cascades to cards. Conversation deletion cascades to messages.

Board reads and mutations should verify that the board belongs to the authenticated user. Card movements must verify that the destination column belongs to the same board.

Currently, the frontend sign-in is only a client-side demo gate. API requests accept an `X-Username` header (defaulting to `user`) and are not authenticated; this is not secure multi-user access control.

## Ordering

Columns and cards use integer `position` fields. Writes should replace the affected list atomically or update the complete ordered list in one transaction.

## Time and IDs

IDs should be application-generated text IDs. Timestamp fields should use ISO-8601 UTC strings. SQLite does not enforce all application invariants; FastAPI routes must validate board and column relationships.

## Migrations

The MVP currently creates tables with `CREATE TABLE IF NOT EXISTS` during startup and seeds the dummy user and default board when absent. Numbered forward migrations are not implemented yet. Add them before introducing schema changes that need to preserve existing database files.

## MVP Constraints

The dummy sign-in may map to one seeded database user. The schema allows additional users and conversations without changing the model in later stages.
