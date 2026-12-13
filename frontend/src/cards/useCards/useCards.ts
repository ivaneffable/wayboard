import { useMemo, useSyncExternalStore } from 'react';
import type { Card, CreateCardInput, UpdateCardPatch } from '../types';
import { cardsStore } from './cardsStore';

type CardActions = {
  createCard: (input: CreateCardInput) => Card;
  updateCard: (id: string, patch: UpdateCardPatch) => Card | undefined;
  deleteCard: (id: string) => boolean;
};

const cardActions: CardActions = {
  createCard: cardsStore.createCard,
  updateCard: cardsStore.updateCard,
  deleteCard: cardsStore.deleteCard,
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
  return useMemo(
    () => cards.filter((card) => card.dayIndex === dayIndex),
    [cards, dayIndex],
  );
}

export function useCardActions(): CardActions {
  return cardActions;
}
