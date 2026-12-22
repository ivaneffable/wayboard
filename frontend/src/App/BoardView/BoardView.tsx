import { formatDayLabel, getDayTone, useCardActions, useCards, type DayTone } from '../../cards';
import { Icon } from '../../common/Icon';
import styles from './BoardView.module.css';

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

type BoardViewProps = {
  onCreateCard: () => void;
  onEditCard: (cardId: string) => void;
};

export function BoardView({ onCreateCard, onEditCard }: BoardViewProps) {
  const cards = useCards();
  const { deleteCard } = useCardActions();

  if (cards.length === 0) {
    return (
      <section className={styles.boardView} aria-label="Board">
        <div className={styles.emptyState}>
          <div className={styles.emptyCard}>
            <span className={styles.emptyBadge}>
              <Icon name="sticky_note_2" className={styles.emptyIcon} />
            </span>
            <h2 className={styles.emptyHeading}>Your board is open</h2>
            <p className={styles.emptyBody}>
              Pin places, food spots, and notes anywhere on the canvas to start shaping your trip.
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
    <section className={styles.boardView} aria-label="Board">
      <ul className={styles.boardCanvas}>
        {cards.map((card) => (
          <li key={card.id} className={styles.boardCard} style={{ left: card.x, top: card.y }}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>{card.title}</h2>
              <span
                className={`${styles.dayBadge} ${dayToneClass(getDayTone(card.dayIndex)) ?? ''}`}
              >
                {formatDayLabel(card.dayIndex)}
              </span>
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
      </ul>
    </section>
  );
}
