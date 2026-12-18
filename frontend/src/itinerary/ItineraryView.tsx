import { useMemo } from 'react';
import { formatDayLabel } from '../cards/formatDayLabel';
import type { Card } from '../cards/types';
import { useCards } from '../cards/useCards';
import './ItineraryView.css';

type DayGroup = {
  dayIndex: number | null;
  cards: Card[];
};

function groupCardsByDay(cards: readonly Card[]): DayGroup[] {
  const unscheduled: Card[] = [];
  const byDay = new Map<number, Card[]>();

  for (const card of cards) {
    if (card.dayIndex === null) {
      unscheduled.push(card);
      continue;
    }

    const existing = byDay.get(card.dayIndex);
    if (existing) {
      existing.push(card);
    } else {
      byDay.set(card.dayIndex, [card]);
    }
  }

  const groups: DayGroup[] = [];

  if (unscheduled.length > 0) {
    groups.push({ dayIndex: null, cards: unscheduled });
  }

  const scheduledDays = [...byDay.keys()].sort((a, b) => a - b);
  for (const dayIndex of scheduledDays) {
    groups.push({ dayIndex, cards: byDay.get(dayIndex)! });
  }

  return groups;
}

function formatCardCount(count: number): string {
  return count === 1 ? '1 card' : `${count} cards`;
}

export function ItineraryView() {
  const cards = useCards();
  const groups = useMemo(() => groupCardsByDay(cards), [cards]);

  if (cards.length === 0) {
    return (
      <section className="itinerary-view" aria-label="Itinerary">
        <p className="view-empty">No stops scheduled yet</p>
      </section>
    );
  }

  return (
    <section className="itinerary-view" aria-label="Itinerary">
      {groups.map((group) => (
        <section
          key={group.dayIndex === null ? 'unscheduled' : group.dayIndex}
          className="itinerary-day"
        >
          <h2>{formatDayLabel(group.dayIndex)}</h2>
          <p className="itinerary-day-count">{formatCardCount(group.cards.length)}</p>
          <ol className="itinerary-day-list">
            {group.cards.map((card, index) => (
              <li key={card.id} className="itinerary-card">
                <span className="itinerary-card-number">{String(index + 1).padStart(2, '0')}</span>
                <h3>{card.title}</h3>
                {card.notes !== '' && <p>{card.notes}</p>}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </section>
  );
}
