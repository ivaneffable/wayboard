import type { Card, CreateCardInput, UpdateCardPatch } from '../types';
import type { CardsStore } from './cardsStore';
import { cardsStore } from './cardsStore';

export type HistoryEntry =
  | { kind: 'create'; card: Card; index: number }
  | { kind: 'delete'; card: Card; index: number }
  | { kind: 'update'; id: string; before: UpdateCardPatch; after: UpdateCardPatch };

export type HistoryStatus = { readonly canUndo: boolean; readonly canRedo: boolean };

export type CardsHistory = Pick<CardsStore, 'createCard' | 'updateCard' | 'deleteCard'> & {
  undo: () => boolean;
  redo: () => boolean;
  getStatus: () => HistoryStatus;
  subscribe: (listener: () => void) => () => void;
};

const HISTORY_LIMIT = 25;

const UPDATE_KEYS = ['title', 'notes', 'dayIndex', 'x', 'y', 'zIndex'] as const;

type Direction = 'undo' | 'redo';

function recordPatchKey<K extends keyof UpdateCardPatch>(
  before: UpdateCardPatch,
  after: UpdateCardPatch,
  existing: Card,
  patch: UpdateCardPatch,
  key: K,
): boolean {
  if (!Object.hasOwn(patch, key)) return false;
  const value = patch[key];
  if (value === undefined) return false;
  if (Object.is(value, existing[key])) return false;
  before[key] = existing[key];
  after[key] = value;
  return true;
}

function buildUpdateEntry(
  id: string,
  existing: Card,
  patch: UpdateCardPatch,
): Extract<HistoryEntry, { kind: 'update' }> | undefined {
  const before: UpdateCardPatch = {};
  const after: UpdateCardPatch = {};
  let changed = false;

  for (const key of UPDATE_KEYS) {
    if (recordPatchKey(before, after, existing, patch, key)) changed = true;
  }

  if (!changed) return undefined;
  return { kind: 'update', id, before, after };
}

export function createCardsHistory(store: CardsStore): CardsHistory {
  const undoStack: HistoryEntry[] = [];
  const redoStack: HistoryEntry[] = [];
  const listeners = new Set<() => void>();
  let status: HistoryStatus = { canUndo: false, canRedo: false };

  function notify(): void {
    for (const listener of [...listeners]) {
      listener();
    }
  }

  function refreshStatus(): void {
    const canUndo = undoStack.length > 0;
    const canRedo = redoStack.length > 0;
    if (canUndo === status.canUndo && canRedo === status.canRedo) return;
    status = { canUndo, canRedo };
    notify();
  }

  function record(entry: HistoryEntry): void {
    undoStack.push(entry);
    redoStack.length = 0;
    while (undoStack.length + redoStack.length > HISTORY_LIMIT) {
      undoStack.shift();
    }
    refreshStatus();
  }

  function applyEntry(entry: HistoryEntry, direction: Direction): boolean {
    switch (entry.kind) {
      case 'create':
        return direction === 'undo'
          ? store.deleteCard(entry.card.id)
          : store.restoreCard(entry.card, entry.index);
      case 'delete':
        return direction === 'undo'
          ? store.restoreCard(entry.card, entry.index)
          : store.deleteCard(entry.card.id);
      case 'update': {
        const patch = direction === 'undo' ? entry.before : entry.after;
        return store.updateCard(entry.id, patch) !== undefined;
      }
    }
  }

  function createCard(input: CreateCardInput): Card {
    const card = store.createCard(input);
    const { allIds } = store.getSnapshot();
    record({ kind: 'create', card, index: allIds.indexOf(card.id) });
    return card;
  }

  function updateCard(id: string, patch: UpdateCardPatch): Card | undefined {
    const existing = store.getSnapshot().byId[id];
    const result = store.updateCard(id, patch);
    if (result === undefined || existing === undefined) return result;

    const entry = buildUpdateEntry(id, existing, patch);
    if (entry) record(entry);
    return result;
  }

  function deleteCard(id: string): boolean {
    const snapshot = store.getSnapshot();
    const card = snapshot.byId[id];
    const index = snapshot.allIds.indexOf(id);
    const deleted = store.deleteCard(id);
    if (!deleted || !card) return deleted;

    record({ kind: 'delete', card, index });
    return deleted;
  }

  function undo(): boolean {
    const entry = undoStack.pop();
    if (entry === undefined) return false;

    const applied = applyEntry(entry, 'undo');
    if (!applied) {
      refreshStatus();
      return false;
    }

    redoStack.push(entry);
    refreshStatus();
    return true;
  }

  function redo(): boolean {
    const entry = redoStack.pop();
    if (entry === undefined) return false;

    const applied = applyEntry(entry, 'redo');
    if (!applied) {
      refreshStatus();
      return false;
    }

    undoStack.push(entry);
    refreshStatus();
    return true;
  }

  function getStatus(): HistoryStatus {
    return status;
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

  return { createCard, updateCard, deleteCard, undo, redo, getStatus, subscribe };
}

export const cardsHistory = createCardsHistory(cardsStore);
