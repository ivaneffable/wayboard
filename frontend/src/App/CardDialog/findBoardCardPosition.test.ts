import { describe, expect, it } from 'vitest';
import type { Card } from '../../cards';
import { findBoardCardPosition } from './findBoardCardPosition';

function makeCard(overrides: Partial<Card> & Pick<Card, 'x' | 'y'>): Card {
  return {
    id: overrides.id ?? 'card-1',
    title: overrides.title ?? 'Card',
    notes: overrides.notes ?? '',
    dayIndex: overrides.dayIndex ?? null,
    x: overrides.x,
    y: overrides.y,
    zIndex: overrides.zIndex ?? 1,
    createdAt: overrides.createdAt ?? 0,
    updatedAt: overrides.updatedAt ?? 0,
  };
}

describe('findBoardCardPosition', () => {
  it('places the first card at (40, 40) on an empty board', () => {
    expect(findBoardCardPosition([])).toEqual({ x: 40, y: 40 });
  });

  it('steps down when (40, 40) is taken', () => {
    const cards = [makeCard({ id: 'first', x: 40, y: 40 })];

    expect(findBoardCardPosition(cards)).toEqual({ x: 40, y: 90 });
  });

  it('steps down twice when (40, 40) and (40, 90) are taken', () => {
    const cards = [
      makeCard({ id: 'first', x: 40, y: 40 }),
      makeCard({ id: 'second', x: 40, y: 90 }),
    ];

    expect(findBoardCardPosition(cards)).toEqual({ x: 40, y: 140 });
  });

  it('does not treat a nearby card as occupying (40, 40)', () => {
    const cards = [makeCard({ id: 'nearby', x: 41, y: 40 })];

    expect(findBoardCardPosition(cards)).toEqual({ x: 40, y: 40 });
  });

  it('reuses a free gap at (40, 40) while (40, 90) is taken', () => {
    const cards = [makeCard({ id: 'below', x: 40, y: 90 })];

    expect(findBoardCardPosition(cards)).toEqual({ x: 40, y: 40 });
  });
});
