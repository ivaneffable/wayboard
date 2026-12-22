import { useMemo } from 'react';
import {
  formatDayLabel,
  getDayTone,
  useCardActions,
  useCards,
  type Card,
  type DayTone,
} from '../../cards';
import { Icon } from '../../common/Icon';
import styles from './ItineraryView.module.css';

type DayGroup = {
  dayIndex: number | null;
  cards: Card[];
};

type ItineraryViewProps = {
  onCreateCard: () => void;
  onEditCard: (cardId: string) => void;
};

function dayToneClass(tone: DayTone): string | undefined {
  switch (tone) {
    case 'unscheduled':
      return styles.toneUnscheduled;
    case 'bubblegum':
      return styles.toneBubblegum;
    case 'mint':
      return styles.toneMint;
    case 'yuzu':
      return styles.toneYuzu;
    case 'tangerine':
      return styles.toneTangerine;
  }
}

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

export function ItineraryView({ onCreateCard, onEditCard }: ItineraryViewProps) {
  const cards = useCards();
  const { deleteCard } = useCardActions();
  const groups = useMemo(() => groupCardsByDay(cards), [cards]);

  if (cards.length === 0) {
    return (
      <section className={styles.itineraryView} aria-label="Itinerary">
        <div className={styles.emptyState}>
          <div className={styles.emptyCard}>
            <span className={styles.emptyBadge}>
              <Icon name="event_note" className={styles.emptyIcon} />
            </span>
            <h2 className={styles.emptyHeading}>No stops scheduled yet</h2>
            <p className={styles.emptyBody}>
              Cards you add to your board will appear here grouped by day or as unscheduled ideas.
            </p>
            <button type="button" className={styles.emptyCta} onClick={onCreateCard}>
              <Icon name="add" className={styles.emptyCtaIcon} />
              Add your first card
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.itineraryView} aria-label="Itinerary">
      {groups.map((group) => (
        <section
          key={group.dayIndex === null ? 'unscheduled' : group.dayIndex}
          className={styles.itineraryDay}
        >
          <div className={styles.dayHeader}>
            <h2 className={`${styles.dayTitle} ${dayToneClass(getDayTone(group.dayIndex)) ?? ''}`}>
              {formatDayLabel(group.dayIndex)}
            </h2>
            <p className={styles.dayCount}>{formatCardCount(group.cards.length)}</p>
          </div>
          <ol className={styles.dayList}>
            {group.cards.map((card, index) => (
              <li key={card.id} className={styles.itineraryCard}>
                <div className={styles.cardHeader}>
                  <h3 className={styles.cardTitle}>{card.title}</h3>
                  <span className={styles.cardNumber}>{String(index + 1).padStart(2, '0')}</span>
                </div>
                {card.notes !== '' && <p className={styles.cardNotes}>{card.notes}</p>}
                <div className={styles.cardControls}>
                  <button
                    type="button"
                    className={styles.editButton}
                    aria-label={`Edit ${card.title}`}
                    onClick={() => onEditCard(card.id)}
                  >
                    <Icon name="edit" className={styles.controlIcon} />
                  </button>
                  <button
                    type="button"
                    className={styles.deleteButton}
                    aria-label={`Delete ${card.title}`}
                    onClick={() => deleteCard(card.id)}
                  >
                    <Icon name="delete" className={styles.controlIcon} />
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </section>
  );
}
