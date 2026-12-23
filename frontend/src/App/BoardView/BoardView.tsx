import { useEffect, useRef } from 'react';
import { useCardActions, useCards } from '../../cards';
import { Icon } from '../../common/Icon';
import styles from './BoardView.module.css';
import { Card } from './Card';
import { useCardDrag } from './useCardDrag';

type BoardViewProps = {
  onCreateCard: () => void;
  onEditCard: (cardId: string) => void;
};

export function BoardView({ onCreateCard, onEditCard }: BoardViewProps) {
  const cards = useCards();
  const { deleteCard, updateCard } = useCardActions();
  const prevIdsRef = useRef<readonly string[] | null>(null);
  const cardElementsRef = useRef(new Map<string, HTMLElement>());
  const drag = useCardDrag({ cards, updateCard });

  useEffect(() => {
    const currentIds = cards.map((card) => card.id);

    if (prevIdsRef.current === null) {
      prevIdsRef.current = currentIds;
      return;
    }

    const previousIds = new Set(prevIdsRef.current);
    const newId = currentIds.find((id) => !previousIds.has(id));
    prevIdsRef.current = currentIds;

    if (newId === undefined) {
      return;
    }

    const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';

    cardElementsRef.current.get(newId)?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
      behavior,
    });
  }, [cards]);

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
    <section
      className={
        drag.boardDragging ? `${styles.boardView} ${styles.boardViewDragging}` : styles.boardView
      }
      aria-label="Board"
    >
      <ul className={styles.boardCanvas}>
        {cards.map((card) => {
          const view = drag.cardView(card);
          const freeze = view.dragging || drag.freezeTransition;

          return (
            <li
              key={card.id}
              ref={(element) => {
                if (element === null) {
                  cardElementsRef.current.delete(card.id);
                  return;
                }
                cardElementsRef.current.set(card.id, element);
              }}
              className={
                freeze ? `${styles.boardCard} ${styles.boardCardDragging}` : styles.boardCard
              }
              style={{
                left: card.x,
                top: card.y,
                zIndex: view.zIndex,
                transform: view.transform,
                // Skip the hover transform transition while dragging so translate3d
                // tracks the pointer, and for one frame after drop/cancel so clearing
                // that transform does not animate. undefined restores the CSS jelly ease.
                transition: freeze ? 'none' : undefined,
              }}
              {...view.pointerHandlers}
            >
              <Card
                card={card}
                dragging={freeze}
                onEdit={() => onEditCard(card.id)}
                onDelete={() => deleteCard(card.id)}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
