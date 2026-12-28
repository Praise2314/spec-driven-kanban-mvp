import "@testing-library/jest-dom";
import { beforeEach, vi } from "vitest";
import { initialData } from "@/lib/kanban";

let mockBoard = structuredClone(initialData);

beforeEach(() => {
  mockBoard = structuredClone(initialData);
});

vi.stubGlobal(
  "fetch",
  vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";

    if (method === "DELETE") {
      const cardId = url.split("/").at(-1);
      if (cardId) {
        mockBoard.cards = Object.fromEntries(
          Object.entries(mockBoard.cards).filter(([id]) => id !== cardId)
        );
        mockBoard.columns = mockBoard.columns.map((column) => ({
          ...column,
          cardIds: column.cardIds.filter((id) => id !== cardId),
        }));
      }
      return new Response(null, { status: 204 });
    }

    if (url === "/api/board") {
      return Response.json(structuredClone(mockBoard));
    }

    const body = init?.body ? JSON.parse(String(init.body)) : {};

    if (url.startsWith("/api/board/columns/")) {
      const columnId = url.split("/").at(-1);
      mockBoard.columns = mockBoard.columns.map((column) =>
        column.id === columnId ? { ...column, title: body.title } : column
      );
      return Response.json(structuredClone(mockBoard));
    }

    if (url === "/api/board/cards" && method === "POST") {
      const cardId = `card-test-${Date.now()}`;
      mockBoard.cards[cardId] = {
        id: cardId,
        title: body.title,
        details: body.details || "No details yet.",
      };
      mockBoard.columns = mockBoard.columns.map((column) =>
        column.id === body.columnId
          ? { ...column, cardIds: [...column.cardIds, cardId] }
          : column
      );
      return Response.json(structuredClone(mockBoard));
    }

    if (url.includes("/cards/") && method === "PUT") {
      const cardId = url.split("/").at(-1);
      if (cardId && mockBoard.cards[cardId] && body.title) {
        mockBoard.cards[cardId] = {
          ...mockBoard.cards[cardId],
          title: body.title,
          details: body.details ?? mockBoard.cards[cardId].details,
        };
      }
      return Response.json(structuredClone(mockBoard));
    }

    return Response.json(structuredClone(mockBoard));
  })
);
