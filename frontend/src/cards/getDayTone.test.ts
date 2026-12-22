import { describe, expect, it } from 'vitest';
import { getDayTone } from './getDayTone';

describe('getDayTone', () => {
  it('returns unscheduled for null', () => {
    expect(getDayTone(null)).toBe('unscheduled');
  });

  it('cycles bubblegum, mint, yuzu, tangerine for days 1-5', () => {
    expect(getDayTone(0)).toBe('bubblegum');
    expect(getDayTone(1)).toBe('mint');
    expect(getDayTone(2)).toBe('yuzu');
    expect(getDayTone(3)).toBe('tangerine');
    expect(getDayTone(4)).toBe('bubblegum');
  });
});
