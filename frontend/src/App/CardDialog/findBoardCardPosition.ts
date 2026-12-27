import type { Card } from '../../cards';

const ORIGIN_X = 40;
const ORIGIN_Y = 40;
const DECK_STEP = 50;

export function findBoardCardPosition(existingCards: readonly Card[]): { x: number; y: number } {
  let x = ORIGIN_X;
  let y = ORIGIN_Y;

  while (existingCards.some((card) => card.x === x && card.y === y)) {
    y += DECK_STEP;
  }

  return { x, y };
}
