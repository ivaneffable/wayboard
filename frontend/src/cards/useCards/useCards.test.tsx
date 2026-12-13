import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import * as barrel from './index';
import { cardsStore } from './cardsStore';
import { useCard, useCardActions, useCards, useCardsByDay } from './useCards';

afterEach(() => {
  for (const id of cardsStore.getSnapshot().allIds) {
    cardsStore.deleteCard(id);
  }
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

      expect(result.current.map((card) => card.id)).toEqual([
        unscheduledA!.id,
        unscheduledB!.id,
      ]);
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
  });
});

describe('useCards barrel', () => {
  it('exports only the four hooks', () => {
    expect(Object.keys(barrel).sort()).toEqual([
      'useCard',
      'useCardActions',
      'useCards',
      'useCardsByDay',
    ]);
    expect(barrel).not.toHaveProperty('cardsStore');
    expect(barrel).not.toHaveProperty('createCardsStore');
  });
});
