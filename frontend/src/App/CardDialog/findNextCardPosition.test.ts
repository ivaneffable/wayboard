import { describe, expect, it } from 'vitest';
import { findNextCardPosition } from './findNextCardPosition';
import type { Card } from '../../cards';

const BOX_WIDTH = 284;
const BOX_HEIGHT = 184;

function makeCard(overrides: Partial<Card> & Pick<Card, 'x' | 'y'>): Card {
  return {
    id: overrides.id ?? 'card-1',
    title: overrides.title ?? 'Card',
    notes: overrides.notes ?? '',
    dayIndex: overrides.dayIndex ?? null,
    x: overrides.x,
    y: overrides.y,
    createdAt: overrides.createdAt ?? 0,
    updatedAt: overrides.updatedAt ?? 0,
  };
}

function sequence(values: number[]): () => number {
  let index = 0;
  return () => {
    const value = values[index] ?? values[values.length - 1] ?? 0;
    index += 1;
    return value;
  };
}

function overlaps(x: number, y: number, card: Card): boolean {
  return (
    x < card.x + BOX_WIDTH &&
    card.x < x + BOX_WIDTH &&
    y < card.y + BOX_HEIGHT &&
    card.y < y + BOX_HEIGHT
  );
}

describe('findNextCardPosition', () => {
  it('places the first card near the top-left of an empty board', () => {
    const min = findNextCardPosition([], sequence([0, 0]));
    const max = findNextCardPosition([], sequence([1, 1]));
    const mid = findNextCardPosition([], sequence([0.5, 0.25]));

    expect(min).toEqual({ x: 80, y: 64 });
    expect(max).toEqual({ x: 180, y: 140 });
    expect(mid.x).toBeGreaterThanOrEqual(80);
    expect(mid.x).toBeLessThanOrEqual(180);
    expect(mid.y).toBeGreaterThanOrEqual(64);
    expect(mid.y).toBeLessThanOrEqual(140);
  });

  it('returns a position that overlaps none of the existing cards and stays at least 40 from the edges', () => {
    const cards = [makeCard({ id: 'a', x: 80, y: 64 }), makeCard({ id: 'b', x: 400, y: 220 })];

    const position = findNextCardPosition(cards, sequence([0.1, 0.2, 0.3, 0.4, 0.5]));

    expect(position.x).toBeGreaterThanOrEqual(40);
    expect(position.y).toBeGreaterThanOrEqual(40);
    expect(cards.every((card) => !overlaps(position.x, position.y, card))).toBe(true);
  });

  it('clamps left and up candidates to at least 40', () => {
    const cards = [makeCard({ x: 50, y: 50 })];
    const position = findNextCardPosition(cards, sequence([0, 0.3, 1]));

    expect(position).toEqual({ x: 40, y: 240 });
    expect(position.x).toBeGreaterThanOrEqual(40);
    expect(position.y).toBeGreaterThanOrEqual(40);
    expect(overlaps(position.x, position.y, cards[0]!)).toBe(false);
  });

  it('falls back to a free grid cell when every ring sample collides', () => {
    const cards = [makeCard({ x: 40, y: 40 })];
    const position = findNextCardPosition(cards, () => 0.75);

    expect(position.x).toBeGreaterThanOrEqual(40);
    expect(position.y).toBeGreaterThanOrEqual(40);
    expect(overlaps(position.x, position.y, cards[0]!)).toBe(false);
    expect(position).toEqual({ x: 324, y: 40 });
  });
});
