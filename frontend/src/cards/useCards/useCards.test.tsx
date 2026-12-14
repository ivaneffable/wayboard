import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let barrel: typeof import('./index');
let cardsHistory: typeof import('./cardsHistory').cardsHistory;
let cardsStore: typeof import('./cardsStore').cardsStore;
let useCard: typeof import('./useCards').useCard;
let useCardActions: typeof import('./useCards').useCardActions;
let useCards: typeof import('./useCards').useCards;
let useCardsByDay: typeof import('./useCards').useCardsByDay;
let useUndoRedo: typeof import('./useCards').useUndoRedo;

beforeEach(async () => {
  vi.resetModules();
  barrel = await import('./index');
  ({ cardsHistory } = await import('./cardsHistory'));
  ({ cardsStore } = await import('./cardsStore'));
  ({ useCard, useCardActions, useCards, useCardsByDay, useUndoRedo } = await import('./useCards'));
});

describe('useCards', () => {
  describe('Reactive ordered card list', () => {
    it('reflects create, update, and delete in id order', () => {
      const { result } = renderHook(() => useCards());

      expect(result.current).toEqual([]);

      let cardA: ReturnType<typeof cardsStore.createCard>;
      let cardB: ReturnType<typeof cardsStore.createCard>;

      act(() => {
        cardA = cardsStore.createCard({ title: 'A' });
        cardB = cardsStore.createCard({ title: 'B' });
      });

      expect(result.current.map((card) => card.id)).toEqual([cardA!.id, cardB!.id]);
      expect(result.current.map((card) => card.title)).toEqual(['A', 'B']);

      act(() => {
        cardsStore.updateCard(cardA!.id, { title: 'Airport' });
      });

      expect(result.current.map((card) => card.title)).toEqual(['Airport', 'B']);

      act(() => {
        cardsStore.deleteCard(cardA!.id);
      });

      expect(result.current.map((card) => card.id)).toEqual([cardB!.id]);
      expect(result.current[0]?.title).toBe('B');
    });

    it('returns the same array reference between changes', () => {
      act(() => {
        cardsStore.createCard({ title: 'A' });
      });

      const { result, rerender } = renderHook(() => useCards());
      const first = result.current;

      rerender();

      expect(result.current).toBe(first);
    });
  });
});

describe('useCard', () => {
  describe('Reactive single card by id', () => {
    it('reads and follows one card', () => {
      let cardA: ReturnType<typeof cardsStore.createCard>;
      act(() => {
        cardA = cardsStore.createCard({ title: 'A' });
      });

      const { result } = renderHook(() => useCard(cardA!.id));

      expect(result.current?.title).toBe('A');

      act(() => {
        cardsStore.updateCard(cardA!.id, { title: 'Airport' });
      });

      expect(result.current?.title).toBe('Airport');
    });

    it('does not re-render when another card changes', () => {
      let cardA: ReturnType<typeof cardsStore.createCard>;
      let cardB: ReturnType<typeof cardsStore.createCard>;
      act(() => {
        cardA = cardsStore.createCard({ title: 'A' });
        cardB = cardsStore.createCard({ title: 'B' });
      });

      let renders = 0;
      renderHook(() => {
        renders++;
        return useCard(cardA!.id);
      });

      const rendersBefore = renders;

      act(() => {
        cardsStore.updateCard(cardB!.id, { title: 'Beach' });
      });

      expect(renders).toBe(rendersBefore);
    });

    it('returns undefined for an unknown or deleted id', () => {
      const { result: missing } = renderHook(() => useCard('missing'));
      expect(missing.current).toBeUndefined();

      let cardA: ReturnType<typeof cardsStore.createCard>;
      act(() => {
        cardA = cardsStore.createCard({ title: 'A' });
      });

      const { result } = renderHook(() => useCard(cardA!.id));
      expect(result.current?.title).toBe('A');

      act(() => {
        cardsStore.deleteCard(cardA!.id);
      });

      expect(result.current).toBeUndefined();
    });
  });
});

describe('useCardsByDay', () => {
  describe('Reactive cards by day', () => {
    it('returns only cards for a numeric day, in id order', () => {
      let day0: ReturnType<typeof cardsStore.createCard>;
      let day1a: ReturnType<typeof cardsStore.createCard>;
      let day1b: ReturnType<typeof cardsStore.createCard>;
      act(() => {
        day0 = cardsStore.createCard({ title: 'Day0', dayIndex: 0 });
        cardsStore.createCard({ title: 'Unscheduled', dayIndex: null });
        day1a = cardsStore.createCard({ title: 'Day1-A', dayIndex: 1 });
        day1b = cardsStore.createCard({ title: 'Day1-B', dayIndex: 1 });
      });

      const { result } = renderHook(() => useCardsByDay(1));

      expect(result.current.map((card) => card.id)).toEqual([day1a!.id, day1b!.id]);
      expect(result.current.map((card) => card.title)).toEqual(['Day1-A', 'Day1-B']);
      expect(result.current.every((card) => card.dayIndex === 1)).toBe(true);
      expect(result.current.some((card) => card.id === day0!.id)).toBe(false);
    });

    it('returns only unscheduled cards when dayIndex is null', () => {
      let unscheduledA: ReturnType<typeof cardsStore.createCard>;
      let unscheduledB: ReturnType<typeof cardsStore.createCard>;
      act(() => {
        cardsStore.createCard({ title: 'Day0', dayIndex: 0 });
        unscheduledA = cardsStore.createCard({ title: 'Unsched-A', dayIndex: null });
        unscheduledB = cardsStore.createCard({ title: 'Unsched-B', dayIndex: null });
      });

      const { result } = renderHook(() => useCardsByDay(null));

      expect(result.current.map((card) => card.id)).toEqual([unscheduledA!.id, unscheduledB!.id]);
      expect(result.current.every((card) => card.dayIndex === null)).toBe(true);
    });

    it('drops a card when it moves out of the watched day', () => {
      let card: ReturnType<typeof cardsStore.createCard>;
      act(() => {
        card = cardsStore.createCard({ title: 'MoveMe', dayIndex: 0 });
        cardsStore.createCard({ title: 'Stay', dayIndex: 0 });
      });

      const { result } = renderHook(() => useCardsByDay(0));

      expect(result.current.map((c) => c.title)).toEqual(['MoveMe', 'Stay']);

      act(() => {
        cardsStore.updateCard(card!.id, { dayIndex: 2 });
      });

      expect(result.current.map((c) => c.title)).toEqual(['Stay']);
      expect(result.current.some((c) => c.id === card!.id)).toBe(false);
    });
  });
});

describe('useCardActions', () => {
  describe('Card actions without subscription', () => {
    it('mutates the collection and updates list consumers', () => {
      const { result: list } = renderHook(() => useCards());
      const { result: actions } = renderHook(() => useCardActions());

      let created: ReturnType<(typeof actions.current)['createCard']>;
      act(() => {
        created = actions.current.createCard({ title: 'ViaActions' });
      });

      expect(created!.title).toBe('ViaActions');
      expect(list.current.map((card) => card.id)).toEqual([created!.id]);
      expect(cardsStore.getSnapshot().byId[created!.id]?.title).toBe('ViaActions');

      act(() => {
        actions.current.updateCard(created!.id, { title: 'Updated' });
      });

      expect(list.current[0]?.title).toBe('Updated');

      act(() => {
        actions.current.deleteCard(created!.id);
      });

      expect(list.current).toEqual([]);
    });

    it('does not re-render an actions-only caller on create/update/delete', () => {
      let renders = 0;
      const { result: actions } = renderHook(() => {
        renders++;
        return useCardActions();
      });

      const rendersBefore = renders;

      act(() => {
        const card = actions.current.createCard({ title: 'A' });
        actions.current.updateCard(card.id, { title: 'B' });
        actions.current.deleteCard(card.id);
      });

      expect(renders).toBe(rendersBefore);
    });

    it('keeps stable action references across rerenders', () => {
      const { result, rerender } = renderHook(() => useCardActions());
      const first = result.current;

      rerender();

      expect(result.current).toBe(first);
      expect(result.current.createCard).toBe(first.createCard);
      expect(result.current.updateCard).toBe(first.updateCard);
      expect(result.current.deleteCard).toBe(first.deleteCard);
    });

    it('returns the collection results for no-op update and delete', () => {
      const { result: actions } = renderHook(() => useCardActions());

      let card: ReturnType<(typeof actions.current)['createCard']>;
      act(() => {
        card = actions.current.createCard({ title: 'A' });
      });

      let updated: ReturnType<(typeof actions.current)['updateCard']>;
      let deletedUnknown: boolean;
      act(() => {
        updated = actions.current.updateCard(card!.id, { title: 'A' });
        deletedUnknown = actions.current.deleteCard('missing');
      });

      expect(updated).toBeUndefined();
      expect(deletedUnknown!).toBe(false);
    });

    it('records undo history for a change made through the actions', () => {
      const { result: list } = renderHook(() => useCards());
      const { result: actions } = renderHook(() => useCardActions());

      let cardA: ReturnType<(typeof actions.current)['createCard']>;
      let cardB: ReturnType<(typeof actions.current)['createCard']>;
      let cardC: ReturnType<(typeof actions.current)['createCard']>;
      act(() => {
        cardA = actions.current.createCard({ title: 'A' });
        cardB = actions.current.createCard({ title: 'B' });
        cardC = actions.current.createCard({ title: 'C' });
      });

      act(() => {
        actions.current.deleteCard(cardB!.id);
      });

      expect(list.current.map((card) => card.id)).toEqual([cardA!.id, cardC!.id]);

      let undone: boolean;
      act(() => {
        undone = cardsHistory.undo();
      });

      expect(undone!).toBe(true);
      expect(list.current.map((card) => card.id)).toEqual([cardA!.id, cardB!.id, cardC!.id]);
      expect(list.current[1]).toEqual(cardB!);
    });
  });
});

describe('useUndoRedo', () => {
  describe('Reactive undo/redo status', () => {
    it('flags follow recorded changes', () => {
      const { result: actions } = renderHook(() => useCardActions());
      const { result } = renderHook(() => useUndoRedo());

      expect(result.current.canUndo).toBe(false);
      expect(result.current.canRedo).toBe(false);

      act(() => {
        actions.current.createCard({ title: 'A' });
      });

      expect(result.current.canUndo).toBe(true);
      expect(result.current.canRedo).toBe(false);
    });

    it('flags follow undo and redo', () => {
      const { result: actions } = renderHook(() => useCardActions());
      const { result } = renderHook(() => useUndoRedo());

      act(() => {
        actions.current.createCard({ title: 'A' });
      });

      act(() => {
        result.current.undo();
      });

      expect(result.current.canUndo).toBe(false);
      expect(result.current.canRedo).toBe(true);

      act(() => {
        result.current.redo();
      });

      expect(result.current.canUndo).toBe(true);
      expect(result.current.canRedo).toBe(false);
    });

    it('re-renders when flags change', () => {
      const { result: actions } = renderHook(() => useCardActions());

      let renders = 0;
      renderHook(() => {
        renders++;
        return useUndoRedo();
      });

      const rendersBefore = renders;

      act(() => {
        actions.current.createCard({ title: 'A' });
      });

      expect(renders).toBeGreaterThan(rendersBefore);
    });

    it('does not re-render on a card change that leaves flags unchanged', () => {
      const { result: actions } = renderHook(() => useCardActions());

      act(() => {
        actions.current.createCard({ title: 'A' });
      });

      let renders = 0;
      renderHook(() => {
        renders++;
        return useUndoRedo();
      });

      const rendersBefore = renders;

      act(() => {
        cardsStore.createCard({ title: 'External' });
      });

      expect(renders).toBe(rendersBefore);
    });

    it('keeps stable undo and redo references across flag changes', () => {
      const { result: actions } = renderHook(() => useCardActions());
      const { result, rerender } = renderHook(() => useUndoRedo());

      const first = result.current;
      const { undo, redo } = first;

      rerender();

      expect(result.current).toBe(first);
      expect(result.current.undo).toBe(undo);
      expect(result.current.redo).toBe(redo);

      act(() => {
        actions.current.createCard({ title: 'A' });
      });

      expect(result.current).not.toBe(first);
      expect(result.current.undo).toBe(undo);
      expect(result.current.redo).toBe(redo);
    });
  });
});

describe('useCards barrel', () => {
  it('exports only the five hooks', () => {
    expect(Object.keys(barrel).sort()).toEqual([
      'useCard',
      'useCardActions',
      'useCards',
      'useCardsByDay',
      'useUndoRedo',
    ]);
    expect(barrel).not.toHaveProperty('cardsStore');
    expect(barrel).not.toHaveProperty('createCardsStore');
    expect(barrel).not.toHaveProperty('cardsHistory');
    expect(barrel).not.toHaveProperty('createCardsHistory');
    expect(barrel).not.toHaveProperty('restoreCard');
  });
});
