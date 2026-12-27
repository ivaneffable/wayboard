import { describe, expect, it, vi } from 'vitest';
import type { Card } from '../types';
import { createCardsStore } from './cardsStore';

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

describe('createCardsStore', () => {
  describe('Normalized immutable snapshot', () => {
    it('starts empty when created with no initial cards', () => {
      const store = createCardsStore();
      const snapshot = store.getSnapshot();

      expect(snapshot.byId).toEqual({});
      expect(snapshot.allIds).toEqual([]);
    });

    it('preserves initial card order in allIds and maps by id', () => {
      const cardA = makeCard({ id: 'a', title: 'A' });
      const cardB = makeCard({ id: 'b', title: 'B' });
      const store = createCardsStore([cardA, cardB]);
      const snapshot = store.getSnapshot();

      expect(snapshot.allIds).toEqual(['a', 'b']);
      expect(snapshot.byId.a).toBe(cardA);
      expect(snapshot.byId.b).toBe(cardB);
    });

    it('returns the same snapshot reference when nothing changed', () => {
      const store = createCardsStore();
      const first = store.getSnapshot();
      const second = store.getSnapshot();

      expect(second).toBe(first);
    });
  });

  describe('Change subscription', () => {
    it('notifies a listener after a change that produces a new snapshot', () => {
      const store = createCardsStore();
      const listener = vi.fn(() => {
        const snapshot = store.getSnapshot();
        expect(snapshot.allIds).toHaveLength(1);
        expect(snapshot.byId[snapshot.allIds[0]!]).toBeDefined();
      });

      store.subscribe(listener);
      store.createCard({ title: 'Trip' });

      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('does not notify after unsubscribe', () => {
      const store = createCardsStore();
      const listener = vi.fn();
      const unsubscribe = store.subscribe(listener);

      unsubscribe();
      store.createCard({ title: 'Trip' });

      expect(listener).not.toHaveBeenCalled();
    });

    it('makes unsubscribe idempotent', () => {
      const store = createCardsStore();
      const listener = vi.fn();
      const unsubscribe = store.subscribe(listener);

      unsubscribe();
      unsubscribe();
      store.createCard({ title: 'Trip' });

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('Create card', () => {
    it('creates with defaults and stamps equal timestamps', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-01-15T12:00:00.000Z'));

      const store = createCardsStore();
      const card = store.createCard({ title: 'Louvre' });

      expect(card).toEqual({
        id: card.id,
        title: 'Louvre',
        notes: '',
        dayIndex: null,
        x: 0,
        y: 0,
        zIndex: 1,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      expect(card.createdAt).toBe(card.updatedAt);

      vi.useRealTimers();
    });

    it('creates with explicit fields', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-01-15T12:00:00.000Z'));

      const store = createCardsStore();
      const card = store.createCard({
        title: 'Louvre',
        notes: 'Buy tickets',
        dayIndex: 1,
        x: 120,
        y: 40,
      });

      expect(card.title).toBe('Louvre');
      expect(card.notes).toBe('Buy tickets');
      expect(card.dayIndex).toBe(1);
      expect(card.x).toBe(120);
      expect(card.y).toBe(40);
      expect(card.createdAt).toBe(Date.now());
      expect(card.updatedAt).toBe(Date.now());

      vi.useRealTimers();
    });

    it('appends the new id, stores the card, and notifies listeners', () => {
      const cardA = makeCard({ id: 'a', title: 'A' });
      const store = createCardsStore([cardA]);
      const before = store.getSnapshot();
      const listener = vi.fn();
      store.subscribe(listener);

      const created = store.createCard({ title: 'B' });
      const after = store.getSnapshot();

      expect(after).not.toBe(before);
      expect(after.allIds).toEqual(['a', created.id]);
      expect(after.byId[created.id]).toBe(created);
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('gives each created card a unique id', () => {
      const store = createCardsStore();
      const first = store.createCard({ title: 'A' });
      const second = store.createCard({ title: 'B' });

      expect(first.id).not.toBe(second.id);
    });

    it('assigns zIndex 1 on an empty store', () => {
      const store = createCardsStore();
      const card = store.createCard({ title: 'First' });

      expect(card.zIndex).toBe(1);
    });

    it('assigns max zIndex + 1 with existing cards', () => {
      const store = createCardsStore();
      store.createCard({ title: 'A' });
      store.createCard({ title: 'B' });
      const third = store.createCard({ title: 'C' });

      expect(third.zIndex).toBe(3);
    });

    it('assigns max zIndex + 1 from initialCards', () => {
      const cardA = makeCard({ id: 'a', title: 'A', zIndex: 2 });
      const cardB = makeCard({ id: 'b', title: 'B', zIndex: 7 });
      const store = createCardsStore([cardA, cardB]);

      const created = store.createCard({ title: 'C' });

      expect(created.zIndex).toBe(8);
    });
  });

  describe('Update card', () => {
    it('patches fields, bumps updatedAt, and notifies listeners', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-01-15T12:00:00.000Z'));

      const cardA = makeCard({ id: 'a', title: 'A', createdAt: 1000, updatedAt: 1000 });
      const store = createCardsStore([cardA]);
      const listener = vi.fn();
      store.subscribe(listener);

      vi.setSystemTime(new Date('2026-01-15T13:00:00.000Z'));
      const updated = store.updateCard('a', { title: 'Airport' });

      expect(updated).toEqual({
        id: 'a',
        title: 'Airport',
        notes: '',
        dayIndex: null,
        x: 0,
        y: 0,
        zIndex: 1,
        createdAt: 1000,
        updatedAt: Date.now(),
      });
      expect(listener).toHaveBeenCalledTimes(1);

      vi.useRealTimers();
    });

    it('can unschedule a card with dayIndex null', () => {
      const cardA = makeCard({ id: 'a', title: 'A', dayIndex: 2 });
      const store = createCardsStore([cardA]);

      const updated = store.updateCard('a', { dayIndex: null });

      expect(updated?.dayIndex).toBeNull();
    });

    it('patches x, y and zIndex as one change', () => {
      const cardA = makeCard({ id: 'a', title: 'A', x: 10, y: 20, zIndex: 1 });
      const store = createCardsStore([cardA]);
      const before = store.getSnapshot();
      const listener = vi.fn();
      store.subscribe(listener);

      const updated = store.updateCard('a', { x: 40, y: 50, zIndex: 2 });
      const after = store.getSnapshot();

      expect(updated).toEqual(expect.objectContaining({ id: 'a', x: 40, y: 50, zIndex: 2 }));
      expect(after).not.toBe(before);
      expect(after.byId.a).toBe(updated);
      expect(after.allIds).toBe(before.allIds);
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('leaves allIds order unchanged when updating zIndex', () => {
      const cardA = makeCard({ id: 'a', title: 'A', zIndex: 1 });
      const cardB = makeCard({ id: 'b', title: 'B', zIndex: 2 });
      const cardC = makeCard({ id: 'c', title: 'C', zIndex: 3 });
      const store = createCardsStore([cardA, cardB, cardC]);
      const before = store.getSnapshot();

      store.updateCard('a', { zIndex: 4 });
      const after = store.getSnapshot();

      expect(after.allIds).toEqual(['a', 'b', 'c']);
      expect(after.allIds).toBe(before.allIds);
      expect(after.byId.a?.zIndex).toBe(4);
    });
  });

  describe('Structural sharing on update', () => {
    it('preserves unrelated card and allIds references', () => {
      const cardA = makeCard({ id: 'a', title: 'A' });
      const cardB = makeCard({ id: 'b', title: 'B' });
      const store = createCardsStore([cardA, cardB]);
      const before = store.getSnapshot();

      store.updateCard('a', { title: 'Airport' });
      const after = store.getSnapshot();

      expect(after).not.toBe(before);
      expect(after.byId.b).toBe(before.byId.b);
      expect(after.allIds).toBe(before.allIds);
      expect(after.byId.a).not.toBe(before.byId.a);
    });
  });

  describe('Quiet no-op for update', () => {
    it('returns undefined for an unknown id without notifying', () => {
      const store = createCardsStore();
      const before = store.getSnapshot();
      const listener = vi.fn();
      store.subscribe(listener);

      const result = store.updateCard('missing', { title: 'Nope' });

      expect(result).toBeUndefined();
      expect(store.getSnapshot()).toBe(before);
      expect(listener).not.toHaveBeenCalled();
    });

    it('returns undefined for an empty or equal patch without bumping updatedAt', () => {
      const cardA = makeCard({ id: 'a', title: 'A', updatedAt: 1000 });
      const store = createCardsStore([cardA]);
      const before = store.getSnapshot();
      const listener = vi.fn();
      store.subscribe(listener);

      expect(store.updateCard('a', {})).toBeUndefined();
      expect(store.updateCard('a', { title: 'A' })).toBeUndefined();
      expect(store.updateCard('a', { title: undefined as unknown as string })).toBeUndefined();

      const after = store.getSnapshot();
      expect(after).toBe(before);
      expect(after.byId.a?.updatedAt).toBe(1000);
      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('Delete card', () => {
    it('removes an existing card, preserves remaining order, and notifies listeners', () => {
      const cardA = makeCard({ id: 'a', title: 'A' });
      const cardB = makeCard({ id: 'b', title: 'B' });
      const cardC = makeCard({ id: 'c', title: 'C' });
      const store = createCardsStore([cardA, cardB, cardC]);
      const before = store.getSnapshot();
      const listener = vi.fn();
      store.subscribe(listener);

      const result = store.deleteCard('b');
      const after = store.getSnapshot();

      expect(result).toBe(true);
      expect(after).not.toBe(before);
      expect(after.allIds).toEqual(['a', 'c']);
      expect(after.byId.b).toBeUndefined();
      expect(after.byId.a).toBe(cardA);
      expect(after.byId.c).toBe(cardC);
      expect(listener).toHaveBeenCalledTimes(1);
    });
  });

  describe('Quiet no-op for delete', () => {
    it('returns false for an unknown or already-deleted id without notifying', () => {
      const cardA = makeCard({ id: 'a', title: 'A' });
      const store = createCardsStore([cardA]);
      const listener = vi.fn();
      store.subscribe(listener);

      expect(store.deleteCard('missing')).toBe(false);
      expect(store.getSnapshot().allIds).toEqual(['a']);
      expect(listener).not.toHaveBeenCalled();

      expect(store.deleteCard('a')).toBe(true);
      const afterDelete = store.getSnapshot();
      listener.mockClear();

      expect(store.deleteCard('a')).toBe(false);
      expect(store.getSnapshot()).toBe(afterDelete);
      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('Restore card', () => {
    it('restores in the middle keeping all fields including updatedAt and notifies', () => {
      const cardA = makeCard({ id: 'a', title: 'A' });
      const cardB = makeCard({
        id: 'b',
        title: 'B',
        notes: 'Keep me',
        dayIndex: 2,
        x: 10,
        y: 20,
        createdAt: 1000,
        updatedAt: 2000,
      });
      const cardC = makeCard({ id: 'c', title: 'C' });
      const store = createCardsStore([cardA, cardC]);
      const before = store.getSnapshot();
      const listener = vi.fn();
      store.subscribe(listener);

      const result = store.restoreCard(cardB, 1);
      const after = store.getSnapshot();

      expect(result).toBe(true);
      expect(after).not.toBe(before);
      expect(after.allIds).toEqual(['a', 'b', 'c']);
      expect(after.byId.b).toBe(cardB);
      expect(after.byId.b?.updatedAt).toBe(2000);
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('keeps the restored card zIndex', () => {
      const cardA = makeCard({ id: 'a', title: 'A', zIndex: 1 });
      const cardB = makeCard({ id: 'b', title: 'B', zIndex: 9 });
      const store = createCardsStore([cardA]);

      expect(store.restoreCard(cardB, 1)).toBe(true);
      expect(store.getSnapshot().byId.b).toBe(cardB);
      expect(store.getSnapshot().byId.b?.zIndex).toBe(9);
    });

    it('appends when restoring at or past the end', () => {
      const cardA = makeCard({ id: 'a', title: 'A' });
      const cardB = makeCard({ id: 'b', title: 'B' });
      const store = createCardsStore([cardA]);

      expect(store.restoreCard(cardB, 1)).toBe(true);
      expect(store.getSnapshot().allIds).toEqual(['a', 'b']);

      const cardC = makeCard({ id: 'c', title: 'C' });
      expect(store.restoreCard(cardC, 99)).toBe(true);
      expect(store.getSnapshot().allIds).toEqual(['a', 'b', 'c']);
    });

    it('restores into an empty collection', () => {
      const cardA = makeCard({ id: 'a', title: 'A', updatedAt: 42 });
      const store = createCardsStore();

      expect(store.restoreCard(cardA, 0)).toBe(true);
      const snapshot = store.getSnapshot();
      expect(snapshot.allIds).toEqual(['a']);
      expect(snapshot.byId.a).toBe(cardA);
    });

    it('clamps a negative index to the start', () => {
      const cardA = makeCard({ id: 'a', title: 'A' });
      const cardB = makeCard({ id: 'b', title: 'B' });
      const store = createCardsStore([cardA]);

      expect(store.restoreCard(cardB, -5)).toBe(true);
      expect(store.getSnapshot().allIds).toEqual(['b', 'a']);
    });
  });

  describe('Quiet no-op for restore', () => {
    it('returns false for an existing id without notifying or changing the snapshot', () => {
      const cardA = makeCard({ id: 'a', title: 'A' });
      const store = createCardsStore([cardA]);
      const before = store.getSnapshot();
      const listener = vi.fn();
      store.subscribe(listener);

      const duplicate = makeCard({ id: 'a', title: 'Different', updatedAt: 999 });
      const result = store.restoreCard(duplicate, 0);

      expect(result).toBe(false);
      expect(store.getSnapshot()).toBe(before);
      expect(store.getSnapshot().byId.a).toBe(cardA);
      expect(listener).not.toHaveBeenCalled();
    });
  });
});
