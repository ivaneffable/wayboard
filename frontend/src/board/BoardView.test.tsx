import { act, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let BoardView: typeof import('./index').BoardView;
let useCardActions: typeof import('../cards/useCards').useCardActions;

beforeEach(async () => {
  vi.resetModules();
  ({ BoardView } = await import('./index'));
  ({ useCardActions } = await import('../cards/useCards'));
});

describe('BoardView', () => {
  it('shows the empty state when there are no cards', () => {
    render(<BoardView />);

    const board = screen.getByRole('region', { name: 'Board' });
    expect(within(board).getByText('Your board is open')).toBeInTheDocument();
  });

  it('shows each card with title, day label, notes when present, and position styles', () => {
    const { createCard } = useCardActions();

    act(() => {
      createCard({
        title: 'Airport',
        notes: 'Arrive early',
        dayIndex: null,
        x: 40,
        y: 80,
      });
      createCard({
        title: 'Hotel',
        notes: '',
        dayIndex: 0,
        x: 120,
        y: 200,
      });
    });

    render(<BoardView />);

    const board = screen.getByRole('region', { name: 'Board' });
    const cards = within(board).getAllByRole('listitem');
    expect(cards).toHaveLength(2);

    const airport = cards[0]!;
    expect(within(airport).getByRole('heading', { name: 'Airport' })).toBeInTheDocument();
    expect(within(airport).getByText('Unscheduled')).toBeInTheDocument();
    expect(within(airport).getByText('Arrive early')).toBeInTheDocument();
    expect(airport).toHaveStyle({ left: '40px', top: '80px' });

    const hotel = cards[1]!;
    expect(within(hotel).getByRole('heading', { name: 'Hotel' })).toBeInTheDocument();
    expect(within(hotel).getByText('Day 1')).toBeInTheDocument();
    expect(within(hotel).queryByText('Arrive early')).not.toBeInTheDocument();
    expect(hotel.querySelector('p')).toBeNull();
    expect(hotel).toHaveStyle({ left: '120px', top: '200px' });
  });

  it('shows a card created after render', () => {
    const { createCard } = useCardActions();
    render(<BoardView />);

    expect(screen.getByText('Your board is open')).toBeInTheDocument();

    act(() => {
      createCard({ title: 'Museum', dayIndex: 1, x: 10, y: 20 });
    });

    const board = screen.getByRole('region', { name: 'Board' });
    expect(within(board).queryByText('Your board is open')).not.toBeInTheDocument();
    expect(within(board).getByRole('heading', { name: 'Museum' })).toBeInTheDocument();
    expect(within(board).getByText('Day 2')).toBeInTheDocument();
  });
});
