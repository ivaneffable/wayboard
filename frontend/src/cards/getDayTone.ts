import type { DayTone } from './types';

const DAY_TONES = ['bubblegum', 'mint', 'yuzu', 'tangerine'] as const satisfies readonly DayTone[];

export function getDayTone(dayIndex: number | null): DayTone {
  if (dayIndex === null) return 'unscheduled';
  return DAY_TONES[dayIndex % DAY_TONES.length] ?? 'bubblegum';
}
