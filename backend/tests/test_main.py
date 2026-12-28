from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    database_path = tmp_path / "test.db"
    monkeypatch.setenv("DATABASE_PATH", str(database_path))

    import app.main as main

    monkeypatch.setattr(main, "DATABASE_PATH", database_path)
    with TestClient(main.app) as test_client:
        yield test_client

    assert database_path.exists()


def test_index(client: TestClient):
    response = client.get("/")

    assert response.status_code == 200
    assert "<html" in response.text.lower()


def test_health_creates_database(client: TestClient):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_seeded_board_is_readable(client: TestClient):
    response = client.get("/api/board")

    assert response.status_code == 200
    board = response.json()
    assert len(board["columns"]) == 5
    assert board["cards"]["card-1"]["title"] == "Align roadmap themes"


def test_unknown_user_is_rejected(client: TestClient):
    response = client.get("/api/board", headers={"X-Username": "unknown"})

    assert response.status_code == 404


def test_rename_column(client: TestClient):
    response = client.put(
        "/api/board/columns/col-backlog",
        json={"title": "Ideas"},
    )

    assert response.status_code == 200
    assert response.json()["columns"][0]["title"] == "Ideas"


def test_create_edit_and_delete_card(client: TestClient):
    created = client.post(
        "/api/board/cards",
        json={"columnId": "col-backlog", "title": "New card", "details": "Notes"},
    )
    assert created.status_code == 201
    new_card = next(
        card
        for card in created.json()["cards"].values()
        if card["title"] == "New card"
    )

    updated = client.put(
        f"/api/board/cards/{new_card['id']}",
        json={"title": "Edited card", "details": "Updated notes"},
    )
    assert updated.status_code == 200
    assert updated.json()["cards"][new_card["id"]]["title"] == "Edited card"

    deleted = client.delete(f"/api/board/cards/{new_card['id']}")
    assert deleted.status_code == 204

    board = client.get("/api/board")
    assert new_card["id"] not in board.json()["cards"]


def test_move_card_between_columns(client: TestClient):
    response = client.put(
        "/api/board/cards/card-1/move",
        json={"columnId": "col-review", "position": 0},
    )

    assert response.status_code == 200
    board = response.json()
    review = next(
        column for column in board["columns"] if column["id"] == "col-review"
    )
    backlog = next(
        column for column in board["columns"] if column["id"] == "col-backlog"
    )
    assert review["cardIds"][0] == "card-1"
    assert "card-1" not in backlog["cardIds"]


def test_reorder_card_within_column(client: TestClient):
    response = client.put(
        "/api/board/cards/card-2/move",
        json={"columnId": "col-backlog", "position": 0},
    )

    assert response.status_code == 200
    backlog = next(
        column
        for column in response.json()["columns"]
        if column["id"] == "col-backlog"
    )
    assert backlog["cardIds"] == ["card-2", "card-1"]


def test_move_card_into_empty_column(client: TestClient):
    import app.main as main

    with main.connect() as connection:
        connection.execute(
            """
            INSERT INTO columns (id, boardId, title, position, createdAt, updatedAt)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            ("col-empty", "board-1", "Empty", 5, main.timestamp(), main.timestamp()),
        )

    response = client.put(
        "/api/board/cards/card-1/move",
        json={"columnId": "col-empty", "position": 0},
    )

    assert response.status_code == 200
    empty = next(
        column for column in response.json()["columns"] if column["id"] == "col-empty"
    )
    assert empty["cardIds"] == ["card-1"]


def test_invalid_column_and_card_ids(client: TestClient):
    missing_column = client.put(
        "/api/board/columns/missing",
        json={"title": "Missing"},
    )
    missing_card = client.put(
        "/api/board/cards/missing",
        json={"title": "Missing"},
    )

    assert missing_column.status_code == 404
    assert missing_card.status_code == 404
