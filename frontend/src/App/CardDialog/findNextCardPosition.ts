import type { Card } from '../../cards';

const CARD_WIDTH = 260;
const CARD_HEIGHT = 160;
const GAP = 24;
const BOX_WIDTH = CARD_WIDTH + GAP;
const BOX_HEIGHT = CARD_HEIGHT + GAP;
const MIN_COORD = 40;
const RING_COUNT = 6;
const SAMPLES_PER_RING = 12;
const RADIUS_STEP = 160;
const X_STRETCH = 1.6;
const GRID_COLUMNS = 3;

function overlaps(x: number, y: number, card: Card): boolean {
  return (
    x < card.x + BOX_WIDTH &&
    card.x < x + BOX_WIDTH &&
    y < card.y + BOX_HEIGHT &&
    card.y < y + BOX_HEIGHT
  );
}

function overlapsAny(x: number, y: number, cards: readonly Card[]): boolean {
  return cards.some((card) => overlaps(x, y, card));
}

function emptyBoardPosition(random: () => number): { x: number; y: number } {
  return { x: 80 + random() * 100, y: 64 + random() * 76 };
}

export function findNextCardPosition(
  existingCards: readonly Card[],
  random: () => number = Math.random,
): { x: number; y: number } {
  if (existingCards.length === 0) {
    return emptyBoardPosition(random);
  }

  const anchorIndex = Math.floor(random() * existingCards.length);
  const anchor = existingCards[anchorIndex] ?? existingCards[0];
  if (anchor === undefined) {
    return emptyBoardPosition(random);
  }

  for (let ring = 1; ring <= RING_COUNT; ring += 1) {
    for (let sample = 0; sample < SAMPLES_PER_RING; sample += 1) {
      const theta = random() * 2 * Math.PI;
      const radius = ring * RADIUS_STEP * (0.75 + 0.5 * random());
      const x = Math.max(MIN_COORD, Math.round(anchor.x + Math.cos(theta) * radius * X_STRETCH));
      const y = Math.max(MIN_COORD, Math.round(anchor.y + Math.sin(theta) * radius));
      if (!overlapsAny(x, y, existingCards)) {
        return { x, y };
      }
    }
  }

  const maxRows = existingCards.length + 1;
  for (let row = 0; row < maxRows; row += 1) {
    for (let col = 0; col < GRID_COLUMNS; col += 1) {
      const x = MIN_COORD + col * BOX_WIDTH;
      const y = MIN_COORD + row * BOX_HEIGHT;
      if (!overlapsAny(x, y, existingCards)) {
        return { x, y };
      }
    }
  }

  let lowestY = existingCards[0]?.y ?? MIN_COORD;
  for (const card of existingCards) {
    if (card.y > lowestY) lowestY = card.y;
  }
  return { x: MIN_COORD, y: lowestY + BOX_HEIGHT };
}
