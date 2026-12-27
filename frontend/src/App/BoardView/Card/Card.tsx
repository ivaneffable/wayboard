import { formatDayLabel, getDayTone, type Card as CardData, type DayTone } from '../../../cards';
import { Icon } from '../../../common/Icon';
import styles from './Card.module.css';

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

type CardProps = {
  card: CardData;
  dragging?: boolean;
  onEdit: () => void;
  onDelete: () => void;
};

export function Card({ card, dragging = false, onEdit, onDelete }: CardProps) {
  return (
    <div className={dragging ? `${styles.card} ${styles.cardDragging}` : styles.card}>
      <div className={styles.cardHeader}>
        <h2 className={styles.cardTitle}>{card.title}</h2>
        <span className={`${styles.dayBadge} ${dayToneClass(getDayTone(card.dayIndex)) ?? ''}`}>
          {formatDayLabel(card.dayIndex)}
        </span>
      </div>
      {card.notes !== '' && <p className={styles.cardNotes}>{card.notes}</p>}
      <div className={styles.cardControls}>
        <button
          type="button"
          className={styles.editButton}
          aria-label={`Edit ${card.title}`}
          onClick={onEdit}
        >
          <Icon name="edit" className={styles.controlIcon} />
        </button>
        <button
          type="button"
          className={styles.deleteButton}
          aria-label={`Delete ${card.title}`}
          onClick={onDelete}
        >
          <Icon name="delete" className={styles.controlIcon} />
        </button>
      </div>
    </div>
  );
}
