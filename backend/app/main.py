import os
import sqlite3
import uuid
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from pathlib import Path

from fastapi import FastAPI, Header, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field


BACKEND_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BACKEND_DIR / "static"
DATABASE_PATH = Path(os.getenv("DATABASE_PATH", BACKEND_DIR / "data" / "app.db"))


def timestamp() -> str:
    return datetime.now(UTC).isoformat()


def connect() -> sqlite3.Connection:
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def create_database() -> None:
    with connect() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                username TEXT NOT NULL UNIQUE,
                createdAt TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS boards (
                id TEXT PRIMARY KEY,
                userId TEXT NOT NULL UNIQUE,
                title TEXT NOT NULL,
                createdAt TEXT NOT NULL,
                updatedAt TEXT NOT NULL,
                FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS columns (
                id TEXT PRIMARY KEY,
                boardId TEXT NOT NULL,
                title TEXT NOT NULL,
                position INTEGER NOT NULL,
                createdAt TEXT NOT NULL,
                updatedAt TEXT NOT NULL,
                FOREIGN KEY (boardId) REFERENCES boards(id) ON DELETE CASCADE,
                UNIQUE(boardId, position)
            );

            CREATE TABLE IF NOT EXISTS cards (
                id TEXT PRIMARY KEY,
                boardId TEXT NOT NULL,
                columnId TEXT NOT NULL,
                title TEXT NOT NULL,
                details TEXT,
                position INTEGER NOT NULL,
                createdAt TEXT NOT NULL,
                updatedAt TEXT NOT NULL,
                FOREIGN KEY (boardId) REFERENCES boards(id) ON DELETE CASCADE,
                FOREIGN KEY (columnId) REFERENCES columns(id) ON DELETE CASCADE,
                UNIQUE(columnId, position)
            );

            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                userId TEXT NOT NULL,
                boardId TEXT NOT NULL,
                createdAt TEXT NOT NULL,
                updatedAt TEXT NOT NULL,
                FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (boardId) REFERENCES boards(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS messages (
                id TEXT PRIMARY KEY,
                conversationId TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
                content TEXT NOT NULL,
                createdAt TEXT NOT NULL,
                FOREIGN KEY (conversationId) REFERENCES conversations(id) ON DELETE CASCADE
            );
            """
        )
        seed_demo_user(connection)


def seed_demo_user(connection: sqlite3.Connection) -> None:
    now = timestamp()
    user = connection.execute(
        "SELECT id FROM users WHERE username = ?", ("user",)
    ).fetchone()
    if user:
        return

    user_id = "user-1"
    board_id = "board-1"
    connection.execute(
        "INSERT INTO users (id, username, createdAt) VALUES (?, ?, ?)",
        (user_id, "user", now),
    )
    connection.execute(
        "INSERT INTO boards (id, userId, title, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)",
        (board_id, user_id, "Kanban Studio", now, now),
    )

    columns = [
        ("col-backlog", "Backlog"),
        ("col-discovery", "Discovery"),
        ("col-progress", "In Progress"),
        ("col-review", "Review"),
        ("col-done", "Done"),
    ]
    for position, (column_id, title) in enumerate(columns):
        connection.execute(
            """
            INSERT INTO columns (id, boardId, title, position, createdAt, updatedAt)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (column_id, board_id, title, position, now, now),
        )

    cards = [
        ("card-1", "col-backlog", "Align roadmap themes", "Draft quarterly themes with impact statements and metrics."),
        ("card-2", "col-backlog", "Gather customer signals", "Review support tags, sales notes, and churn feedback."),
        ("card-3", "col-discovery", "Prototype analytics view", "Sketch initial dashboard layout and key drill-downs."),
        ("card-4", "col-progress", "Refine status language", "Standardize column labels and tone across the board."),
        ("card-5", "col-progress", "Design card layout", "Add hierarchy and spacing for scanning dense lists."),
        ("card-6", "col-review", "QA micro-interactions", "Verify hover, focus, and loading states."),
        ("card-7", "col-done", "Ship marketing page", "Final copy approved and asset pack delivered."),
        ("card-8", "col-done", "Close onboarding sprint", "Document release notes and share internally."),
    ]
    positions: dict[str, int] = {}
    for card_id, column_id, title, details in cards:
        position = positions.get(column_id, 0)
        positions[column_id] = position + 1
        connection.execute(
            """
            INSERT INTO cards (id, boardId, columnId, title, details, position, createdAt, updatedAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (card_id, board_id, column_id, title, details, position, now, now),
        )


@asynccontextmanager
async def lifespan(_: FastAPI):
    create_database()
    yield


app = FastAPI(title="Project Management MVP", lifespan=lifespan)


class RenameColumn(BaseModel):
    title: str = Field(min_length=1)


class CreateCard(BaseModel):
    columnId: str
    title: str = Field(min_length=1)
    details: str = ""


class UpdateCard(BaseModel):
    title: str | None = Field(default=None, min_length=1)
    details: str | None = None


class MoveCard(BaseModel):
    columnId: str
    position: int | None = Field(default=None, ge=0)


def get_user_id(username: str) -> str:
    with connect() as connection:
        user = connection.execute(
            "SELECT id FROM users WHERE username = ?", (username,)
        ).fetchone()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return str(user["id"])


def get_board_id(connection: sqlite3.Connection, user_id: str) -> str:
    board = connection.execute(
        "SELECT id FROM boards WHERE userId = ?", (user_id,)
    ).fetchone()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    return str(board["id"])


def get_board(username: str) -> dict:
    user_id = get_user_id(username)
    with connect() as connection:
        board_id = get_board_id(connection, user_id)
        column_rows = connection.execute(
            """
            SELECT id, title
            FROM columns
            WHERE boardId = ?
            ORDER BY position
            """,
            (board_id,),
        ).fetchall()
        card_rows = connection.execute(
            """
            SELECT id, title, details
            FROM cards
            WHERE boardId = ?
            ORDER BY position
            """,
            (board_id,),
        ).fetchall()

    card_map = {
        str(row["id"]): {
            "id": str(row["id"]),
            "title": str(row["title"]),
            "details": row["details"] or "",
        }
        for row in card_rows
    }

    columns = []
    with connect() as connection:
        for column in column_rows:
            card_ids = [
                str(row["id"])
                for row in connection.execute(
                    """
                    SELECT id
                    FROM cards
                    WHERE boardId = ? AND columnId = ?
                    ORDER BY position
                    """,
                    (board_id, column["id"]),
                ).fetchall()
            ]
            columns.append(
                {
                    "id": str(column["id"]),
                    "title": str(column["title"]),
                    "cardIds": card_ids,
                }
            )

    return {"columns": columns, "cards": card_map}


@app.get("/api/health")
def health() -> dict[str, str]:
    create_database()
    return {"status": "ok", "database": DATABASE_PATH.name}


@app.get("/api/board")
def read_board(x_username: str = Header(default="user", alias="X-Username")):
    return get_board(x_username)


@app.put("/api/board/columns/{column_id}")
def rename_column(
    column_id: str,
    payload: RenameColumn,
    x_username: str = Header(default="user", alias="X-Username"),
):
    user_id = get_user_id(x_username)
    with connect() as connection:
        board_id = get_board_id(connection, user_id)
        cursor = connection.execute(
            "UPDATE columns SET title = ?, updatedAt = ? WHERE id = ? AND boardId = ?",
            (payload.title.strip(), timestamp(), column_id, board_id),
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Column not found")
    return get_board(x_username)


@app.post("/api/board/cards", status_code=201)
def create_card(
    payload: CreateCard,
    x_username: str = Header(default="user", alias="X-Username"),
):
    user_id = get_user_id(x_username)
    card_id = f"card-{uuid.uuid4().hex}"
    now = timestamp()
    with connect() as connection:
        board_id = get_board_id(connection, user_id)
        column = connection.execute(
            "SELECT id FROM columns WHERE id = ? AND boardId = ?",
            (payload.columnId, board_id),
        ).fetchone()
        if not column:
            raise HTTPException(status_code=404, detail="Column not found")
        position = connection.execute(
            "SELECT COUNT(*) AS count FROM cards WHERE columnId = ?",
            (payload.columnId,),
        ).fetchone()["count"]
        connection.execute(
            """
            INSERT INTO cards (id, boardId, columnId, title, details, position, createdAt, updatedAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                card_id,
                board_id,
                payload.columnId,
                payload.title.strip(),
                payload.details.strip(),
                position,
                now,
                now,
            ),
        )
    return get_board(x_username)


@app.put("/api/board/cards/{card_id}")
def update_card(
    card_id: str,
    payload: UpdateCard,
    x_username: str = Header(default="user", alias="X-Username"),
):
    user_id = get_user_id(x_username)
    with connect() as connection:
        board_id = get_board_id(connection, user_id)
        card = connection.execute(
            "SELECT id FROM cards WHERE id = ? AND boardId = ?",
            (card_id, board_id),
        ).fetchone()
        if not card:
            raise HTTPException(status_code=404, detail="Card not found")

        if payload.title is not None:
            connection.execute(
                "UPDATE cards SET title = ?, updatedAt = ? WHERE id = ?",
                (payload.title.strip(), timestamp(), card_id),
            )
        if payload.details is not None:
            connection.execute(
                "UPDATE cards SET details = ?, updatedAt = ? WHERE id = ?",
                (payload.details.strip(), timestamp(), card_id),
            )
    return get_board(x_username)


@app.put("/api/board/cards/{card_id}/move")
def move_card(
    card_id: str,
    payload: MoveCard,
    x_username: str = Header(default="user", alias="X-Username"),
):
    user_id = get_user_id(x_username)
    with connect() as connection:
        board_id = get_board_id(connection, user_id)
        card = connection.execute(
            "SELECT id, columnId FROM cards WHERE id = ? AND boardId = ?",
            (card_id, board_id),
        ).fetchone()
        if not card:
            raise HTTPException(status_code=404, detail="Card not found")
        destination = connection.execute(
            "SELECT id FROM columns WHERE id = ? AND boardId = ?",
            (payload.columnId, board_id),
        ).fetchone()
        if not destination:
            raise HTTPException(status_code=404, detail="Column not found")

        old_column_id = str(card["columnId"])
        if old_column_id != payload.columnId:
            destination_count = connection.execute(
                "SELECT COUNT(*) AS count FROM cards WHERE columnId = ?",
                (payload.columnId,),
            ).fetchone()["count"]
            connection.execute(
                "UPDATE cards SET columnId = ?, position = ?, updatedAt = ? WHERE id = ?",
                (payload.columnId, destination_count, timestamp(), card_id),
            )

        destination_rows = connection.execute(
            "SELECT id FROM cards WHERE columnId = ? ORDER BY position",
            (payload.columnId,),
        ).fetchall()
        for temporary_position, row in enumerate(destination_rows, start=1):
            connection.execute(
                "UPDATE cards SET position = ? WHERE id = ?",
                (-temporary_position, str(row["id"])),
            )

        rows = connection.execute(
            "SELECT id FROM cards WHERE columnId = ? AND id != ? ORDER BY position",
            (payload.columnId, card_id),
        ).fetchall()
        card_ids = [str(row["id"]) for row in rows]
        target_position = payload.position
        if target_position is None:
            target_position = len(card_ids)
        target_position = min(target_position, len(card_ids))
        card_ids.insert(target_position, card_id)

        for position, ordered_card_id in enumerate(card_ids):
            connection.execute(
                "UPDATE cards SET position = ?, updatedAt = ? WHERE id = ?",
                (position, timestamp(), ordered_card_id),
            )

        if old_column_id != payload.columnId:
            old_rows = connection.execute(
                "SELECT id FROM cards WHERE columnId = ? ORDER BY position",
                (old_column_id,),
            ).fetchall()
            for position, row in enumerate(old_rows):
                connection.execute(
                    "UPDATE cards SET position = ? WHERE id = ?",
                    (position, str(row["id"])),
                )
    return get_board(x_username)


@app.delete("/api/board/cards/{card_id}", status_code=204)
def delete_card(
    card_id: str,
    x_username: str = Header(default="user", alias="X-Username"),
):
    user_id = get_user_id(x_username)
    with connect() as connection:
        board_id = get_board_id(connection, user_id)
        card = connection.execute(
            "SELECT id, columnId FROM cards WHERE id = ? AND boardId = ?",
            (card_id, board_id),
        ).fetchone()
        if not card:
            raise HTTPException(status_code=404, detail="Card not found")
        column_id = str(card["columnId"])
        connection.execute("DELETE FROM cards WHERE id = ?", (card_id,))
        rows = connection.execute(
            "SELECT id FROM cards WHERE columnId = ? ORDER BY position",
            (column_id,),
        ).fetchall()
        for position, row in enumerate(rows):
            connection.execute(
                "UPDATE cards SET position = ? WHERE id = ?",
                (position, str(row["id"])),
            )
    return None


app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
