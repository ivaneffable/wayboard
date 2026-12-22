import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Card } from '../../cards';
import { formatDayLabel, useCardActions, useCards } from '../../cards';
import { BoardView } from './index';

vi.mock('../../cards', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../cards')>();
  return {
    ...actual,
    formatDayLabel: vi.fn(),
    useCardActions: vi.fn(),
    useCards: vi.fn(),
  };
});

const mockedFormatDayLabel = vi.mocked(formatDayLabel);
const mockedUseCardActions = vi.mocked(useCardActions);
const mockedUseCards = vi.mocked(useCards);
const deleteCard = vi.fn();

function makeCard(overrides: Partial<Card> & Pick<Card, 'id' | 'title'>): Card {
  return {
    notes: '',
    dayIndex: null,
    x: 0,
    y: 0,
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

describe('BoardView', () => {
  beforeEach(() => {
    deleteCard.mockReset();
    mockedUseCards.mockReturnValue([]);
    mockedUseCardActions.mockReturnValue({
      createCard: vi.fn(),
      updateCard: vi.fn(),
      deleteCard,
    });
    mockedFormatDayLabel.mockImplementation((dayIndex) => `day-label:${String(dayIndex)}`);
  });

  it('shows the empty state when there are no cards', () => {
    renderBoard();

    const board = screen.getByRole('region', { name: 'Board' });
    expect(within(board).getByText('Your board is open')).toBeInTheDocument();
  });

  it('shows each card with title, day label, notes when present, and position styles', () => {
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
    expect(within(airport).getByText('day-label:null')).toBeInTheDocument();
    expect(within(airport).getByText('Arrive early')).toBeInTheDocument();
    expect(airport).toHaveStyle({ left: '40px', top: '80px' });
    expect(mockedFormatDayLabel).toHaveBeenCalledWith(null);

    const hotel = cards[1]!;
    expect(within(hotel).getByRole('heading', { name: 'Hotel' })).toBeInTheDocument();
    expect(within(hotel).getByText('day-label:0')).toBeInTheDocument();
    expect(within(hotel).queryByText('Arrive early')).not.toBeInTheDocument();
    expect(hotel.querySelector('p')).toBeNull();
    expect(hotel).toHaveStyle({ left: '120px', top: '200px' });
    expect(mockedFormatDayLabel).toHaveBeenCalledWith(0);
  });

  it('calls onEditCard with the card id when Edit is activated', () => {
    mockedUseCards.mockReturnValue([
      makeCard({ id: 'museum', title: 'Museum', dayIndex: 0, x: 40, y: 80 }),
    ]);

    const { onEditCard } = renderBoard();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Museum' }));

    expect(onEditCard).toHaveBeenCalledTimes(1);
    expect(onEditCard).toHaveBeenCalledWith('museum');
  });

  it('calls deleteCard with the card id when Delete is activated', () => {
    mockedUseCards.mockReturnValue([
      makeCard({ id: 'museum', title: 'Museum', dayIndex: 0, x: 40, y: 80 }),
    ]);

    renderBoard();
    fireEvent.click(screen.getByRole('button', { name: 'Delete Museum' }));

    expect(deleteCard).toHaveBeenCalledTimes(1);
    expect(deleteCard).toHaveBeenCalledWith('museum');
  });

  it('calls onCreateCard from the empty-state Add your first card button', () => {
    const { onCreateCard } = renderBoard();

    fireEvent.click(screen.getByRole('button', { name: 'Add your first card' }));

    expect(onCreateCard).toHaveBeenCalledTimes(1);
  });
});
