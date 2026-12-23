import { describe, expect, it, vi } from 'vitest';
import type { Card, CardsSnapshot, CreateCardInput, UpdateCardPatch } from '../types';
import type { CardsStore } from './cardsStore';
import { createCardsStore } from './cardsStore';
import { createCardsHistory } from './cardsHistory';

function makeCard(overrides: Partial<Card> & Pick<Card, 'id' | 'title'>): Card {
  return {
    notes: '',
    dayIndex: null,
    x: 0,
    y: 0,
    zIndex: 1,
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

function applyPatchKey<K extends keyof UpdateCardPatch>(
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

function createFakeStore(initialCards: Card[] = []) {
  let snapshot: CardsSnapshot = {
    byId: Object.fromEntries(initialCards.map((card) => [card.id, card])),
    allIds: initialCards.map((card) => card.id),
  };

  return {
    getSnapshot: vi.fn(() => snapshot),
    subscribe: vi.fn(() => () => {}),
    createCard: vi.fn((input: CreateCardInput) => {
      const card = makeCard({ id: `new-${snapshot.allIds.length}`, ...input });
      snapshot = {
        byId: { ...snapshot.byId, [card.id]: card },
        allIds: [...snapshot.allIds, card.id],
      };
      return card;
    }),
    updateCard: vi.fn((id: string, patch: UpdateCardPatch) => {
      const existing = snapshot.byId[id];
      if (!existing) return undefined;

      const keys = ['title', 'notes', 'dayIndex', 'x', 'y', 'zIndex'] as const;
      let changed = false;
      const next: Card = { ...existing };
      for (const key of keys) {
        if (applyPatchKey(next, existing, patch, key)) changed = true;
      }
      if (!changed) return undefined;

      next.updatedAt = existing.updatedAt + 1;
      snapshot = {
        byId: { ...snapshot.byId, [id]: next },
        allIds: snapshot.allIds,
      };
      return next;
    }),
    deleteCard: vi.fn((id: string) => {
      if (!(id in snapshot.byId)) return false;
      const { [id]: _removed, ...byId } = snapshot.byId;
      snapshot = {
        byId,
        allIds: snapshot.allIds.filter((cardId) => cardId !== id),
      };
      return true;
    }),
    restoreCard: vi.fn((card: Card, index: number) => {
      if (card.id in snapshot.byId) return false;
      const clampedIndex = Math.max(0, Math.min(index, snapshot.allIds.length));
      const allIds = [...snapshot.allIds];
      allIds.splice(clampedIndex, 0, card.id);
      snapshot = {
        byId: { ...snapshot.byId, [card.id]: card },
        allIds,
      };
      return true;
    }),
  } satisfies CardsStore;
}

describe('createCardsHistory', () => {
  describe('wrapped actions', () => {
    it('createCard calls the store and returns its result', () => {
      const store = createFakeStore();
      const history = createCardsHistory(store);

      const result = history.createCard({ title: 'Airport' });

      expect(store.createCard).toHaveBeenCalledTimes(1);
      expect(store.createCard).toHaveBeenCalledWith({ title: 'Airport' });
      expect(result.title).toBe('Airport');
      expect(result.id).toBe('new-0');
    });

    it('updateCard calls the store and returns its result', () => {
      const existing = makeCard({ id: 'c1', title: 'A' });
      const store = createFakeStore([existing]);
      const history = createCardsHistory(store);

      const result = history.updateCard('c1', { title: 'Airport' });

      expect(store.updateCard).toHaveBeenCalledTimes(1);
      expect(store.updateCard).toHaveBeenCalledWith('c1', { title: 'Airport' });
      expect(result).toEqual(expect.objectContaining({ id: 'c1', title: 'Airport' }));
    });

    it('updateCard passes through undefined for a no-op', () => {
      const store = createFakeStore([makeCard({ id: 'c1', title: 'A' })]);
      const history = createCardsHistory(store);

      const result = history.updateCard('c1', { title: 'A' });

      expect(store.updateCard).toHaveBeenCalledWith('c1', { title: 'A' });
      expect(result).toBeUndefined();
    });

    it('deleteCard calls the store and returns its result', () => {
      const store = createFakeStore([makeCard({ id: 'c1', title: 'A' })]);
      const history = createCardsHistory(store);

      const result = history.deleteCard('c1');

      expect(store.deleteCard).toHaveBeenCalledTimes(1);
      expect(store.deleteCard).toHaveBeenCalledWith('c1');
      expect(result).toBe(true);
    });

    it('deleteCard passes through false for a missing id', () => {
      const store = createFakeStore();
      const history = createCardsHistory(store);

      const result = history.deleteCard('missing');

      expect(store.deleteCard).toHaveBeenCalledWith('missing');
      expect(result).toBe(false);
    });
  });

  describe('recording', () => {
    it('create records the card and its index', () => {
      const a = makeCard({ id: 'a', title: 'A' });
      const store = createFakeStore([a]);
      const history = createCardsHistory(store);

      const created = history.createCard({ title: 'B' });
      store.deleteCard.mockClear();

      expect(history.undo()).toBe(true);
      expect(store.deleteCard).toHaveBeenCalledWith(created.id);
    });

    it('delete records the card and index captured before deleting', () => {
      const a = makeCard({ id: 'a', title: 'A' });
      const b = makeCard({ id: 'b', title: 'B', notes: 'keep', updatedAt: 9 });
      const c = makeCard({ id: 'c', title: 'C' });
      const store = createFakeStore([a, b, c]);
      const history = createCardsHistory(store);

      expect(history.deleteCard('b')).toBe(true);
      store.restoreCard.mockClear();

      expect(history.undo()).toBe(true);
      expect(store.restoreCard).toHaveBeenCalledWith(b, 1);
    });

    it('update records only changed fields in before/after', () => {
      const existing = makeCard({
        id: 'c1',
        title: 'A',
        notes: 'same',
        x: 10,
        y: 20,
      });
      const store = createFakeStore([existing]);
      const history = createCardsHistory(store);

      history.updateCard('c1', { title: 'Airport', notes: 'same', x: 10 });
      store.updateCard.mockClear();

      expect(history.undo()).toBe(true);
      expect(store.updateCard).toHaveBeenCalledWith('c1', { title: 'A' });
    });

    it('no-op update is not recorded and leaves the redo stack alone', () => {
      const store = createFakeStore([makeCard({ id: 'c1', title: 'A' })]);
      const history = createCardsHistory(store);

      history.createCard({ title: 'B' });
      expect(history.undo()).toBe(true);
      expect(history.getStatus()).toEqual({ canUndo: false, canRedo: true });

      const result = history.updateCard('c1', { title: 'A' });

      expect(result).toBeUndefined();
      expect(history.getStatus()).toEqual({ canUndo: false, canRedo: true });
      expect(history.redo()).toBe(true);
    });

    it('no-op delete is not recorded and leaves the redo stack alone', () => {
      const store = createFakeStore([makeCard({ id: 'c1', title: 'A' })]);
      const history = createCardsHistory(store);

      history.createCard({ title: 'B' });
      expect(history.undo()).toBe(true);
      expect(history.getStatus()).toEqual({ canUndo: false, canRedo: true });

      const result = history.deleteCard('missing');

      expect(result).toBe(false);
      expect(history.getStatus()).toEqual({ canUndo: false, canRedo: true });
      expect(history.redo()).toBe(true);
    });

    it('a recorded change clears the redo stack', () => {
      const store = createFakeStore();
      const history = createCardsHistory(store);

      history.createCard({ title: 'A' });
      expect(history.undo()).toBe(true);
      expect(history.getStatus().canRedo).toBe(true);

      history.createCard({ title: 'B' });

      expect(history.getStatus()).toEqual({ canUndo: true, canRedo: false });
      expect(history.redo()).toBe(false);
    });

    it('enforces HISTORY_LIMIT of 25 across both stacks by dropping the oldest', () => {
      const store = createFakeStore();
      const history = createCardsHistory(store);

      for (let i = 0; i < 26; i++) {
        history.createCard({ title: `Card ${i}` });
      }

      let undone = 0;
      while (history.undo()) undone += 1;

      expect(undone).toBe(25);
      expect(history.undo()).toBe(false);
      // First created card is still present — its entry was dropped.
      expect(store.getSnapshot().byId['new-0']).toBeDefined();
    });
  });

  describe('undo / redo', () => {
    it('undo create deletes the card; redo create restores it', () => {
      const store = createFakeStore();
      const history = createCardsHistory(store);
      const created = history.createCard({ title: 'Airport' });

      store.deleteCard.mockClear();
      store.restoreCard.mockClear();

      expect(history.undo()).toBe(true);
      expect(store.deleteCard).toHaveBeenCalledWith(created.id);

      expect(history.redo()).toBe(true);
      expect(store.restoreCard).toHaveBeenCalledWith(created, 0);
    });

    it('undo delete restores the card; redo delete deletes it again', () => {
      const a = makeCard({ id: 'a', title: 'A' });
      const b = makeCard({ id: 'b', title: 'B', notes: 'keep', updatedAt: 9 });
      const c = makeCard({ id: 'c', title: 'C' });
      const store = createFakeStore([a, b, c]);
      const history = createCardsHistory(store);

      history.deleteCard('b');
      store.restoreCard.mockClear();
      store.deleteCard.mockClear();

      expect(history.undo()).toBe(true);
      expect(store.restoreCard).toHaveBeenCalledWith(b, 1);

      expect(history.redo()).toBe(true);
      expect(store.deleteCard).toHaveBeenCalledWith('b');
    });

    it('undo update applies before; redo update applies after', () => {
      const existing = makeCard({ id: 'c1', title: 'A', notes: 'n' });
      const store = createFakeStore([existing]);
      const history = createCardsHistory(store);

      history.updateCard('c1', { title: 'Airport' });
      store.updateCard.mockClear();

      expect(history.undo()).toBe(true);
      expect(store.updateCard).toHaveBeenCalledWith('c1', { title: 'A' });

      store.updateCard.mockClear();
      expect(history.redo()).toBe(true);
      expect(store.updateCard).toHaveBeenCalledWith('c1', { title: 'Airport' });
    });

    it('undoes a drop by restoring x, y and zIndex; redo reapplies', () => {
      const store = createCardsStore();
      const history = createCardsHistory(store);
      const created = history.createCard({ title: 'A', x: 10, y: 20 });

      history.updateCard(created.id, { x: 40, y: 50, zIndex: 5 });

      expect(history.undo()).toBe(true);
      expect(store.getSnapshot().byId[created.id]).toEqual(
        expect.objectContaining({
          x: 10,
          y: 20,
          zIndex: created.zIndex,
        }),
      );
      expect(history.getStatus().canUndo).toBe(true);

      expect(history.redo()).toBe(true);
      expect(store.getSnapshot().byId[created.id]).toEqual(
        expect.objectContaining({
          x: 40,
          y: 50,
          zIndex: 5,
        }),
      );
    });

    it('undoing a create and redoing it restores the same zIndex', () => {
      const store = createCardsStore();
      const history = createCardsHistory(store);
      history.createCard({ title: 'A' });
      const created = history.createCard({ title: 'B' });
      const zIndex = created.zIndex;

      expect(history.undo()).toBe(true);
      expect(store.getSnapshot().byId[created.id]).toBeUndefined();

      expect(history.redo()).toBe(true);
      expect(store.getSnapshot().byId[created.id]?.zIndex).toBe(zIndex);
    });

    it('undoes in LIFO order', () => {
      const store = createFakeStore();
      const history = createCardsHistory(store);

      const first = history.createCard({ title: 'First' });
      const second = history.createCard({ title: 'Second' });
      store.deleteCard.mockClear();

      expect(history.undo()).toBe(true);
      expect(store.deleteCard).toHaveBeenLastCalledWith(second.id);

      expect(history.undo()).toBe(true);
      expect(store.deleteCard).toHaveBeenLastCalledWith(first.id);
      expect(store.deleteCard).toHaveBeenCalledTimes(2);
    });

    it('returns false on empty undo and redo stacks without calling the store', () => {
      const store = createFakeStore();
      const history = createCardsHistory(store);

      expect(history.undo()).toBe(false);
      expect(history.redo()).toBe(false);
      expect(store.deleteCard).not.toHaveBeenCalled();
      expect(store.restoreCard).not.toHaveBeenCalled();
      expect(store.updateCard).not.toHaveBeenCalled();
    });

    it('drops an unapplicable entry without pushing it to the other stack or throwing', () => {
      const existing = makeCard({ id: 'c1', title: 'A' });
      const store = createFakeStore([existing]);
      const history = createCardsHistory(store);

      history.updateCard('c1', { title: 'Airport' });
      // External delete makes the update entry unapplicable.
      store.deleteCard('c1');
      store.updateCard.mockClear();
      store.deleteCard.mockClear();
      store.restoreCard.mockClear();

      expect(history.undo()).toBe(false);
      expect(store.updateCard).toHaveBeenCalledWith('c1', { title: 'A' });
      expect(history.redo()).toBe(false);
      expect(history.undo()).toBe(false);
      expect(store.restoreCard).not.toHaveBeenCalled();
    });

    it('continues with remaining entries after dropping an unapplicable one', () => {
      const a = makeCard({ id: 'a', title: 'A' });
      const store = createFakeStore([a]);
      const history = createCardsHistory(store);

      const created = history.createCard({ title: 'B' });
      history.updateCard('a', { title: 'Airport' });
      // External delete makes the update entry unapplicable.
      store.deleteCard('a');
      store.deleteCard.mockClear();

      expect(history.undo()).toBe(false);

      expect(history.undo()).toBe(true);
      expect(store.deleteCard).toHaveBeenCalledWith(created.id);
    });
  });

  describe('getStatus / subscribe', () => {
    it('flags change after record, undo, and redo', () => {
      const store = createFakeStore();
      const history = createCardsHistory(store);

      expect(history.getStatus()).toEqual({ canUndo: false, canRedo: false });

      history.createCard({ title: 'A' });
      expect(history.getStatus()).toEqual({ canUndo: true, canRedo: false });

      expect(history.undo()).toBe(true);
      expect(history.getStatus()).toEqual({ canUndo: false, canRedo: true });

      expect(history.redo()).toBe(true);
      expect(history.getStatus()).toEqual({ canUndo: true, canRedo: false });
    });

    it('returns the same status reference when flags do not change', () => {
      const store = createFakeStore([makeCard({ id: 'c1', title: 'A' })]);
      const history = createCardsHistory(store);

      history.createCard({ title: 'B' });
      const afterRecord = history.getStatus();
      expect(afterRecord).toEqual({ canUndo: true, canRedo: false });

      history.createCard({ title: 'C' });
      expect(history.getStatus()).toBe(afterRecord);

      const afterNoOp = history.getStatus();
      expect(history.updateCard('c1', { title: 'A' })).toBeUndefined();
      expect(history.getStatus()).toBe(afterNoOp);
    });

    it('notifies listeners when flags flip and unsubscribe stops notifications', () => {
      const store = createFakeStore();
      const history = createCardsHistory(store);
      const listener = vi.fn();

      const unsubscribe = history.subscribe(listener);

      history.createCard({ title: 'A' });
      expect(listener).toHaveBeenCalledTimes(1);

      // Flags stay canUndo:true, canRedo:false — no notify.
      history.createCard({ title: 'B' });
      expect(listener).toHaveBeenCalledTimes(1);

      history.undo();
      expect(listener).toHaveBeenCalledTimes(2);

      unsubscribe();
      history.redo();
      expect(listener).toHaveBeenCalledTimes(2);
    });
  });
});
