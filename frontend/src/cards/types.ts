export type Card = {
  id: string;
  title: string;
  notes: string;
  dayIndex: number | null; // null = unscheduled, 0 = Day 1
  x: number;
  y: number;
  zIndex: number;
  createdAt: number; // epoch ms
  updatedAt: number; // epoch ms
};
export type CreateCardInput = { title: string } & Partial<
  Pick<Card, 'notes' | 'dayIndex' | 'x' | 'y'>
>;
export type UpdateCardPatch = Partial<
  Pick<Card, 'title' | 'notes' | 'dayIndex' | 'x' | 'y' | 'zIndex'>
>;
export type CardsSnapshot = {
  readonly byId: Readonly<Record<string, Card>>;
  readonly allIds: readonly string[];
};
export type DayTone = 'unscheduled' | 'bubblegum' | 'mint' | 'yuzu' | 'tangerine';
