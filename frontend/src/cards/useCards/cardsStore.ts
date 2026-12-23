import type { Card, CardsSnapshot, CreateCardInput, UpdateCardPatch } from '../types';

export type CardsStore = {
  getSnapshot: () => CardsSnapshot;
  subscribe: (listener: () => void) => () => void;
  createCard: (input: CreateCardInput) => Card;
  updateCard: (id: string, patch: UpdateCardPatch) => Card | undefined;
  deleteCard: (id: string) => boolean;
  restoreCard: (card: Card, index: number) => boolean;
};

type UpdatableKey = keyof UpdateCardPatch;

function applyPatchKey<K extends UpdatableKey>(
  next: Card,
  existing: Card,
  patch: UpdateCardPatch,
  key: K,
): boolean {
  if (!Object.hasOwn(patch, key)) return false;
  const value = patch[key];
  if (value === undefined) return false;
  if (Object.is(value, existing[key])) return false;
  next[key] = value;
  return true;
}

function buildInitialSnapshot(initialCards: Card[] = []): CardsSnapshot {
  return {
    byId: Object.fromEntries(initialCards.map((card) => [card.id, card])),
    allIds: [...new Set(initialCards.map((card) => card.id))],
  };
}

export function createCardsStore(initialCards?: Card[]): CardsStore {
  let snapshot: CardsSnapshot = buildInitialSnapshot(initialCards);
  const listeners = new Set<() => void>();

  function notify(): void {
    for (const listener of [...listeners]) {
      listener();
    }
  }

  function getSnapshot(): CardsSnapshot {
    return snapshot;
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      listeners.delete(listener);
    };
  }

  function createCard(input: CreateCardInput): Card {
    const now = Date.now();
    const zIndex = Math.max(0, ...Object.values(snapshot.byId).map((card) => card.zIndex)) + 1;
    const card: Card = {
      id: crypto.randomUUID(),
      title: input.title,
      notes: input.notes ?? '',
      dayIndex: input.dayIndex ?? null,
      x: input.x ?? 0,
      y: input.y ?? 0,
      zIndex,
      createdAt: now,
      updatedAt: now,
    };

    snapshot = {
      byId: { ...snapshot.byId, [card.id]: card },
      allIds: [...snapshot.allIds, card.id],
    };
    notify();
    return card;
  }

  function updateCard(id: string, patch: UpdateCardPatch): Card | undefined {
    const existing = snapshot.byId[id];
    if (!existing) return undefined;

    const keys = ['title', 'notes', 'dayIndex', 'x', 'y', 'zIndex'] as const;
    let changed = false;
    const next: Card = { ...existing };

    for (const key of keys) {
      if (applyPatchKey(next, existing, patch, key)) changed = true;
    }

    if (!changed) return undefined;

    next.updatedAt = Date.now();
    snapshot = {
      byId: { ...snapshot.byId, [id]: next },
      allIds: snapshot.allIds,
    };
    notify();
    return next;
  }

  function deleteCard(id: string): boolean {
    if (!(id in snapshot.byId)) return false;

    const { [id]: _removed, ...byId } = snapshot.byId;
    snapshot = {
      byId,
      allIds: snapshot.allIds.filter((cardId) => cardId !== id),
    };
    notify();
    return true;
  }

  function restoreCard(card: Card, index: number): boolean {
    if (card.id in snapshot.byId) return false;

    const clampedIndex = Math.max(0, Math.min(index, snapshot.allIds.length));
    const allIds = [...snapshot.allIds];
    allIds.splice(clampedIndex, 0, card.id);

    snapshot = {
      byId: { ...snapshot.byId, [card.id]: card },
      allIds,
    };
    notify();
    return true;
  }

  return { getSnapshot, subscribe, createCard, updateCard, deleteCard, restoreCard };
}

export const cardsStore = createCardsStore();
