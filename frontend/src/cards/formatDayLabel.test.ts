import { describe, expect, it } from 'vitest';
import { formatDayLabel } from './formatDayLabel';

describe('formatDayLabel', () => {
  it('returns Unscheduled for null', () => {
    expect(formatDayLabel(null)).toBe('Unscheduled');
  });

  it('returns Day 1 for index 0', () => {
    expect(formatDayLabel(0)).toBe('Day 1');
  });

  it('returns Day 3 for index 2', () => {
    expect(formatDayLabel(2)).toBe('Day 3');
  });
});
