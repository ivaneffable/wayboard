import { formatDayLabel, useCardActions, useCards } from '../../cards';
import './BoardView.css';

type BoardViewProps = {
  onCreateCard: () => void;
  onEditCard: (cardId: string) => void;
};

export function BoardView({ onCreateCard, onEditCard }: BoardViewProps) {
  const cards = useCards();
  const { deleteCard } = useCardActions();

  if (cards.length === 0) {
    return (
      <section className="board-view" aria-label="Board">
        <p className="view-empty">Your board is open</p>
        <button type="button" onClick={onCreateCard}>
          Add your first card
        </button>
      </section>
    );
  }

  return (
    <section className="board-view" aria-label="Board">
      <ul className="board-canvas">
        {cards.map((card) => (
          <li key={card.id} className="board-card" style={{ left: card.x, top: card.y }}>
            <h2>{card.title}</h2>
            <span>{formatDayLabel(card.dayIndex)}</span>
            {card.notes !== '' && <p>{card.notes}</p>}
            <div className="card-controls">
              <button
                type="button"
                aria-label={`Edit ${card.title}`}
                onClick={() => onEditCard(card.id)}
              >
                Edit
              </button>
              <button
                type="button"
                aria-label={`Delete ${card.title}`}
                onClick={() => deleteCard(card.id)}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
