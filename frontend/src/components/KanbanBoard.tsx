"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { KanbanColumn } from "@/components/KanbanColumn";
import { KanbanCardPreview } from "@/components/KanbanCardPreview";
import { moveCard, type BoardData } from "@/lib/kanban";

type KanbanBoardProps = {
  onLogout?: () => void;
};

export const KanbanBoard = ({ onLogout }: KanbanBoardProps) => {
  const [board, setBoard] = useState<BoardData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);

  const applyBoard = (nextBoard: BoardData) => setBoard(nextBoard);

  const saveBoardChange = async (
    url: string,
    init: RequestInit,
    previousBoard: BoardData
  ): Promise<boolean> => {
    setIsSaving(true);
    setMutationError("");
    try {
      const response = await fetch(url, init);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      if (response.status !== 204) {
        applyBoard(await response.json());
      }
      return true;
    } catch {
      setBoard(previousBoard);
      setMutationError(
        "Could not save the change. The previous board state was restored. Please try again."
      );
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    const loadBoard = async () => {
      try {
        const response = await fetch("/api/board");
        if (!response.ok) {
          throw new Error("Unable to load the board.");
        }
        applyBoard(await response.json());
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : "Unable to load the board.");
      }
    };
    void loadBoard();
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const cardsById = useMemo(() => board?.cards ?? {}, [board]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveCardId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCardId(null);

    if (!over || active.id === over.id) {
      return;
    }

    if (!board) return;

    const activeId = active.id as string;
    const overId = over.id as string;
    const destinationColumn = board.columns.find(
      (column) =>
        column.id === overId ||
        `${column.id}-empty-drop` === overId ||
        column.cardIds.includes(overId)
    );
    if (!destinationColumn || isSaving) return;

    const previousBoard = board;
    const targetId = overId === `${destinationColumn.id}-empty-drop`
      ? destinationColumn.id
      : overId;
    const nextColumns = moveCard(board.columns, activeId, targetId);
    const position =
      nextColumns.find((column) => column.id === destinationColumn.id)?.cardIds.indexOf(activeId) ??
      -1;
    setBoard({ ...board, columns: nextColumns });
    void saveBoardChange(`/api/board/cards/${activeId}/move`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ columnId: destinationColumn.id, position }),
    }, previousBoard);
  };

  const handleRenameColumn = (columnId: string, title: string) => {
    if (!board || isSaving) return;
    const previousBoard = board;
    setBoard({
      ...board,
      columns: board.columns.map((column) =>
        column.id === columnId ? { ...column, title } : column
      ),
    });
    void saveBoardChange(`/api/board/columns/${columnId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    }, previousBoard);
  };

  const handleAddCard = (columnId: string, title: string, details: string) => {
    if (!board || isSaving) return Promise.resolve(false);
    return saveBoardChange("/api/board/cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ columnId, title, details }),
    }, board);
  };

  const handleDeleteCard = (columnId: string, cardId: string) => {
    if (!board || isSaving) return;
    const previousBoard = board;
    setBoard({
      ...board,
      cards: Object.fromEntries(
        Object.entries(board.cards).filter(([id]) => id !== cardId)
      ),
      columns: board.columns.map((column) =>
        column.id === columnId
          ? { ...column, cardIds: column.cardIds.filter((id) => id !== cardId) }
          : column
      ),
    });
    void saveBoardChange(
      `/api/board/cards/${cardId}`,
      { method: "DELETE" },
      previousBoard
    );
  };

  const handleEditCard = (cardId: string, title: string, details: string) => {
    if (!board || isSaving) return Promise.resolve(false);
    const previousBoard = board;
    setBoard({
      ...board,
      cards: {
        ...board.cards,
        [cardId]: { id: cardId, title, details },
      },
    });
    return saveBoardChange(`/api/board/cards/${cardId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, details }),
    }, previousBoard);
  };

  const activeCard = activeCardId ? cardsById[activeCardId] : null;

  if (!board) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="rounded-2xl border border-[var(--stroke)] bg-white px-6 py-5 text-center shadow-[var(--shadow)]">
          <p className="text-sm font-semibold text-[var(--navy-dark)]">
            {loadError || "Loading board..."}
          </p>
          {loadError ? (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-full bg-[var(--secondary-purple)] px-4 py-2 text-xs font-semibold text-white"
            >
              Retry
            </button>
          ) : null}
        </div>
      </main>
    );
  }

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute left-0 top-0 h-[420px] w-[420px] -translate-x-1/3 -translate-y-1/3 rounded-full bg-[radial-gradient(circle,_rgba(32,157,215,0.25)_0%,_rgba(32,157,215,0.05)_55%,_transparent_70%)]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[520px] w-[520px] translate-x-1/4 translate-y-1/4 rounded-full bg-[radial-gradient(circle,_rgba(117,57,145,0.18)_0%,_rgba(117,57,145,0.05)_55%,_transparent_75%)]" />

      <main className="relative mx-auto flex min-h-screen max-w-[1500px] flex-col gap-10 px-6 pb-16 pt-12">
        <header className="flex flex-col gap-6 rounded-[32px] border border-[var(--stroke)] bg-white/80 p-8 shadow-[var(--shadow)] backdrop-blur">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[var(--gray-text)]">
                Single Board Kanban
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold text-[var(--navy-dark)]">
                Kanban Studio
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--gray-text)]">
                Keep momentum visible. Rename columns, drag cards between stages,
                and capture quick notes without getting buried in settings.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {onLogout ? (
                <button
                  type="button"
                  onClick={onLogout}
                  className="rounded-full border border-[var(--stroke)] px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[var(--navy-dark)]"
                >
                  Log out
                </button>
              ) : null}
              <div className="rounded-2xl border border-[var(--stroke)] bg-[var(--surface)] px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--gray-text)]">
                  Focus
                </p>
                <p className="mt-2 text-lg font-semibold text-[var(--primary-blue)]">
                  One board. Five columns. Zero clutter.
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {board.columns.map((column) => (
              <div
                key={column.id}
                className="flex items-center gap-2 rounded-full border border-[var(--stroke)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--navy-dark)]"
              >
                <span className="h-2 w-2 rounded-full bg-[var(--accent-yellow)]" />
                {column.title}
              </div>
            ))}
          </div>
        </header>

        {mutationError ? (
          <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
            {mutationError}
          </p>
        ) : null}

        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <section className={`grid gap-6 lg:grid-cols-5 ${isSaving ? "pointer-events-none opacity-70" : ""}`}>
            {board.columns.map((column) => (
              <KanbanColumn
                key={column.id}
                column={column}
                cards={column.cardIds.map((cardId) => board.cards[cardId])}
                onRename={handleRenameColumn}
                onAddCard={handleAddCard}
                onDeleteCard={handleDeleteCard}
                onEditCard={handleEditCard}
                disabled={isSaving}
              />
            ))}
          </section>
          <DragOverlay>
            {activeCard ? (
              <div className="w-[260px]">
                <KanbanCardPreview card={activeCard} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </main>
    </div>
  );
};
