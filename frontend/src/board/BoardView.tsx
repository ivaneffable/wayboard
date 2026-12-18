import { formatDayLabel } from '../cards/formatDayLabel';
import { useCards } from '../cards/useCards';
import './BoardView.css';

export function BoardView() {
  const cards = useCards();

  if (cards.length === 0) {
    return (
      <section className="board-view" aria-label="Board">
        <p className="view-empty">Your board is open</p>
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
          </li>
        ))}
      </ul>
    </section>
  );
}
