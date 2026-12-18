import { act, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let ItineraryView: typeof import('./index').ItineraryView;
let useCardActions: typeof import('../cards/useCards').useCardActions;

beforeEach(async () => {
  vi.resetModules();
  ({ ItineraryView } = await import('./index'));
  ({ useCardActions } = await import('../cards/useCards'));
});

describe('ItineraryView', () => {
  it('shows the empty state when there are no cards', () => {
    render(<ItineraryView />);

    const itinerary = screen.getByRole('region', { name: 'Itinerary' });
    expect(within(itinerary).getByText('No stops scheduled yet')).toBeInTheDocument();
  });

  it('groups cards as Unscheduled, Day 1, Day 3 with no empty Day 2', () => {
    const { createCard } = useCardActions();

    act(() => {
      createCard({ title: 'Museum', dayIndex: 2 });
      createCard({ title: 'Hotel', dayIndex: 0 });
      createCard({ title: 'Airport', dayIndex: null });
    });

    render(<ItineraryView />);

    const itinerary = screen.getByRole('region', { name: 'Itinerary' });
    const dayHeadings = within(itinerary).getAllByRole('heading', { level: 2 });
    expect(dayHeadings.map((heading) => heading.textContent)).toEqual([
      'Unscheduled',
      'Day 1',
      'Day 3',
    ]);
    expect(within(itinerary).queryByRole('heading', { name: 'Day 2' })).not.toBeInTheDocument();
  });

  it('shows group counts and zero-padded numbering in creation order', () => {
    const { createCard } = useCardActions();

    act(() => {
      createCard({ title: 'First stop', notes: 'Pack light', dayIndex: 0 });
      createCard({ title: 'Second stop', notes: '', dayIndex: 0 });
      createCard({ title: 'Solo day', dayIndex: 1 });
    });

    render(<ItineraryView />);

    const itinerary = screen.getByRole('region', { name: 'Itinerary' });

    const day1Group = within(itinerary).getByRole('heading', { name: 'Day 1' }).closest('section')!;
    expect(within(day1Group).getByText('2 cards')).toBeInTheDocument();

    const day1Items = within(day1Group).getAllByRole('listitem');
    expect(day1Items).toHaveLength(2);
    expect(within(day1Items[0]!).getByText('01')).toBeInTheDocument();
    expect(within(day1Items[0]!).getByRole('heading', { name: 'First stop' })).toBeInTheDocument();
    expect(within(day1Items[0]!).getByText('Pack light')).toBeInTheDocument();
    expect(within(day1Items[1]!).getByText('02')).toBeInTheDocument();
    expect(within(day1Items[1]!).getByRole('heading', { name: 'Second stop' })).toBeInTheDocument();
    expect(day1Items[1]!.querySelector('p')).toBeNull();

    const day2Group = within(itinerary).getByRole('heading', { name: 'Day 2' }).closest('section')!;
    expect(within(day2Group).getByText('1 card')).toBeInTheDocument();
    expect(within(day2Group).getByText('01')).toBeInTheDocument();
    expect(within(day2Group).getByRole('heading', { name: 'Solo day' })).toBeInTheDocument();
  });
});
