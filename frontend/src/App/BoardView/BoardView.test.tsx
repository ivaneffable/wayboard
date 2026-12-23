import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Card } from '../../cards';
import { useCardActions, useCards } from '../../cards';
import { BoardView } from './index';

vi.mock('../../cards', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../cards')>();
  return {
    ...actual,
    useCardActions: vi.fn(),
    useCards: vi.fn(),
  };
});

const mockedUseCardActions = vi.mocked(useCardActions);
const mockedUseCards = vi.mocked(useCards);
const deleteCard = vi.fn();
const updateCard = vi.fn();
const scrollIntoView = vi.fn();

class TestPointerEvent extends MouseEvent {
  readonly pointerId: number;

  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 0;
  }
}

function installPointerEvent() {
  if (typeof window.PointerEvent === 'function') {
    return;
  }

  window.PointerEvent = TestPointerEvent as typeof PointerEvent;
}

function makeCard(overrides: Partial<Card> & Pick<Card, 'id' | 'title'>): Card {
  return {
    notes: '',
    dayIndex: null,
    x: 0,
    y: 0,
    zIndex: 1,
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

function renderBoard(
  props: {
    onCreateCard?: () => void;
    onEditCard?: (cardId: string) => void;
  } = {},
) {
  const onCreateCard = props.onCreateCard ?? vi.fn();
  const onEditCard = props.onEditCard ?? vi.fn();
  return {
    onCreateCard,
    onEditCard,
    ...render(<BoardView onCreateCard={onCreateCard} onEditCard={onEditCard} />),
  };
}

function cardItem(title: string): HTMLElement {
  const heading = screen.getByRole('heading', { name: title });
  const item = heading.closest('li');
  if (item === null) {
    throw new Error(`No list item for card "${title}"`);
  }
  return item;
}

function pointerDrag(
  target: Element,
  from: { x: number; y: number },
  to: { x: number; y: number },
  options: { release?: boolean } = {},
) {
  fireEvent.pointerDown(target, {
    button: 0,
    pointerId: 1,
    clientX: from.x,
    clientY: from.y,
  });
  fireEvent.pointerMove(target, {
    pointerId: 1,
    clientX: to.x,
    clientY: to.y,
  });
  if (options.release !== false) {
    fireEvent.pointerUp(target, {
      pointerId: 1,
      clientX: to.x,
      clientY: to.y,
    });
  }
}

describe('BoardView', () => {
  const originalSetPointerCapture = HTMLElement.prototype.setPointerCapture;
  const originalReleasePointerCapture = HTMLElement.prototype.releasePointerCapture;
  const originalHasPointerCapture = HTMLElement.prototype.hasPointerCapture;
  const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;

  beforeEach(() => {
    deleteCard.mockReset();
    updateCard.mockReset();
    scrollIntoView.mockReset();
    mockedUseCards.mockReturnValue([]);
    mockedUseCardActions.mockReturnValue({
      createCard: vi.fn(),
      updateCard,
      deleteCard,
    });
    installPointerEvent();
    HTMLElement.prototype.setPointerCapture = vi.fn();
    HTMLElement.prototype.releasePointerCapture = vi.fn();
    HTMLElement.prototype.hasPointerCapture = vi.fn(() => true);
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
  });

  afterEach(() => {
    HTMLElement.prototype.setPointerCapture = originalSetPointerCapture;
    HTMLElement.prototype.releasePointerCapture = originalReleasePointerCapture;
    HTMLElement.prototype.hasPointerCapture = originalHasPointerCapture;
    HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
  });

  it('shows the empty state when there are no cards', () => {
    renderBoard();

    const board = screen.getByRole('region', { name: 'Board' });
    expect(within(board).getByText('Your board is open')).toBeInTheDocument();
  });

  it('renders each card at its board position', () => {
    mockedUseCards.mockReturnValue([
      makeCard({
        id: 'airport',
        title: 'Airport',
        notes: 'Arrive early',
        dayIndex: null,
        x: 40,
        y: 80,
      }),
      makeCard({
        id: 'hotel',
        title: 'Hotel',
        notes: '',
        dayIndex: 0,
        x: 120,
        y: 200,
      }),
    ]);

    renderBoard();

    const board = screen.getByRole('region', { name: 'Board' });
    const cards = within(board).getAllByRole('listitem');
    expect(cards).toHaveLength(2);

    const airport = cards[0]!;
    expect(within(airport).getByRole('heading', { name: 'Airport' })).toBeInTheDocument();
    expect(airport).toHaveStyle({ left: '40px', top: '80px' });

    const hotel = cards[1]!;
    expect(within(hotel).getByRole('heading', { name: 'Hotel' })).toBeInTheDocument();
    expect(hotel).toHaveStyle({ left: '120px', top: '200px' });
  });

  it('calls onCreateCard from the empty-state Add your first card button', () => {
    const { onCreateCard } = renderBoard();

    fireEvent.click(screen.getByRole('button', { name: 'Add your first card' }));

    expect(onCreateCard).toHaveBeenCalledTimes(1);
  });

  it('stacks cards by style.zIndex', () => {
    mockedUseCards.mockReturnValue([
      makeCard({ id: 'airport', title: 'Airport', zIndex: 2 }),
      makeCard({ id: 'hotel', title: 'Hotel', zIndex: 5 }),
    ]);

    renderBoard();

    expect(cardItem('Airport')).toHaveStyle({ zIndex: '2' });
    expect(cardItem('Hotel')).toHaveStyle({ zIndex: '5' });
  });

  it('commits one update and bumps zIndex after a drag past 4px', () => {
    mockedUseCards.mockReturnValue([
      makeCard({ id: 'airport', title: 'Airport', x: 40, y: 80, zIndex: 1 }),
      makeCard({ id: 'hotel', title: 'Hotel', x: 120, y: 200, zIndex: 4 }),
    ]);

    renderBoard();

    pointerDrag(cardItem('Airport'), { x: 10, y: 10 }, { x: 20, y: 16 });

    expect(updateCard).toHaveBeenCalledTimes(1);
    expect(updateCard).toHaveBeenCalledWith('airport', { x: 50, y: 86, zIndex: 5 });
  });

  it('writes nothing when the pointer moves less than 4px', () => {
    mockedUseCards.mockReturnValue([
      makeCard({ id: 'airport', title: 'Airport', x: 40, y: 80, zIndex: 1 }),
    ]);

    renderBoard();

    pointerDrag(cardItem('Airport'), { x: 10, y: 10 }, { x: 12, y: 10 });

    expect(updateCard).not.toHaveBeenCalled();
    expect(cardItem('Airport')).toHaveStyle({ left: '40px', top: '80px' });
  });

  it('does not drag when pressing Edit or Delete', () => {
    mockedUseCards.mockReturnValue([
      makeCard({ id: 'airport', title: 'Airport', x: 40, y: 80, zIndex: 1 }),
    ]);

    const { onEditCard } = renderBoard();
    const edit = screen.getByRole('button', { name: 'Edit Airport' });
    const remove = screen.getByRole('button', { name: 'Delete Airport' });
    const item = cardItem('Airport');

    fireEvent.pointerDown(edit, { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(item, { pointerId: 1, clientX: 30, clientY: 30 });
    fireEvent.pointerUp(item, { pointerId: 1, clientX: 30, clientY: 30 });
    fireEvent.click(edit);

    fireEvent.pointerDown(remove, { button: 0, pointerId: 2, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(item, { pointerId: 2, clientX: 40, clientY: 40 });
    fireEvent.pointerUp(item, { pointerId: 2, clientX: 40, clientY: 40 });
    fireEvent.click(remove);

    expect(updateCard).not.toHaveBeenCalled();
    expect(onEditCard).toHaveBeenCalledWith('airport');
    expect(deleteCard).toHaveBeenCalledWith('airport');
  });

  it('snaps back on Escape without writing an update', () => {
    mockedUseCards.mockReturnValue([
      makeCard({ id: 'airport', title: 'Airport', x: 40, y: 80, zIndex: 1 }),
    ]);

    renderBoard();
    const item = cardItem('Airport');

    pointerDrag(item, { x: 10, y: 10 }, { x: 40, y: 30 }, { release: false });
    expect(item).toHaveStyle({ transform: 'translate3d(30px, 20px, 0)' });

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(updateCard).not.toHaveBeenCalled();
    expect(item).toHaveStyle({ left: '40px', top: '80px' });
    expect(item.style.transform).toBe('');
  });

  it('does not scroll cards that are present on mount', () => {
    mockedUseCards.mockReturnValue([makeCard({ id: 'airport', title: 'Airport', x: 40, y: 80 })]);

    renderBoard();

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('scrolls a card into view when it appears after mount', () => {
    const airport = makeCard({ id: 'airport', title: 'Airport', x: 40, y: 80, zIndex: 1 });
    const hotel = makeCard({ id: 'hotel', title: 'Hotel', x: 40, y: 90, zIndex: 2 });
    mockedUseCards.mockReturnValue([airport]);

    const { rerender, onCreateCard, onEditCard } = renderBoard();
    mockedUseCards.mockReturnValue([airport, hotel]);
    rerender(<BoardView onCreateCard={onCreateCard} onEditCard={onEditCard} />);

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'smooth',
    });
  });
});
