import { useMemo, useSyncExternalStore } from 'react';
import type { Card, CreateCardInput, UpdateCardPatch } from '../types';
import type { HistoryStatus } from './cardsHistory';
import { cardsHistory } from './cardsHistory';
import { cardsStore } from './cardsStore';

type CardActions = {
  createCard: (input: CreateCardInput) => Card;
  updateCard: (id: string, patch: UpdateCardPatch) => Card | undefined;
  deleteCard: (id: string) => boolean;
};

type UndoRedo = HistoryStatus & {
  undo: () => boolean;
  redo: () => boolean;
};

const cardActions: CardActions = {
  createCard: cardsHistory.createCard,
  updateCard: cardsHistory.updateCard,
  deleteCard: cardsHistory.deleteCard,
};

export function useCards(): readonly Card[] {
  const snapshot = useSyncExternalStore(cardsStore.subscribe, cardsStore.getSnapshot);
  return useMemo(
    () =>
      snapshot.allIds
        .map((id) => snapshot.byId[id])
        .filter((card): card is Card => card !== undefined),
    [snapshot],
  );
}

export function useCard(id: string): Card | undefined {
  return useSyncExternalStore(cardsStore.subscribe, () => cardsStore.getSnapshot().byId[id]);
}

export function useCardsByDay(dayIndex: number | null): readonly Card[] {
  const cards = useCards();
  return useMemo(() => cards.filter((card) => card.dayIndex === dayIndex), [cards, dayIndex]);
}

export function useCardActions(): CardActions {
  return cardActions;
}

export function useUndoRedo(): UndoRedo {
  const status = useSyncExternalStore(cardsHistory.subscribe, cardsHistory.getStatus);
  return useMemo(
    () => ({
      undo: cardsHistory.undo,
      redo: cardsHistory.redo,
      ...status,
    }),
    [status],
  );
}
