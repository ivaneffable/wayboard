export function formatDayLabel(dayIndex: number | null): string {
  return dayIndex === null ? 'Unscheduled' : `Day ${dayIndex + 1}`;
}
