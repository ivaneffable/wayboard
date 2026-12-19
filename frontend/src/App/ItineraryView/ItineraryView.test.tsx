import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let ItineraryView: typeof import('./index').ItineraryView;
let cardsStore: typeof import('../../cards/useCards/cardsStore').cardsStore;
let useCardActions: typeof import('../../cards').useCardActions;

beforeEach(async () => {
  vi.resetModules();
  ({ ItineraryView } = await import('./index'));
  ({ cardsStore } = await import('../../cards/useCards/cardsStore'));
  ({ useCardActions } = await import('../../cards'));
});

function renderItinerary(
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
    ...render(<ItineraryView onCreateCard={onCreateCard} onEditCard={onEditCard} />),
  };
}

describe('ItineraryView', () => {
  it('shows the empty state when there are no cards', () => {
    renderItinerary();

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

    renderItinerary();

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

    renderItinerary();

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

  it('calls onEditCard with the card id when Edit is activated', () => {
    const { createCard } = useCardActions();
    let cardId = '';

    act(() => {
      cardId = createCard({ title: 'Museum', dayIndex: 0 }).id;
    });

    const { onEditCard } = renderItinerary();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Museum' }));

    expect(onEditCard).toHaveBeenCalledTimes(1);
    expect(onEditCard).toHaveBeenCalledWith(cardId);
  });

  it('removes the card from the store when Delete is activated', () => {
    const { createCard } = useCardActions();
    let cardId = '';

    act(() => {
      cardId = createCard({ title: 'Museum', dayIndex: 0 }).id;
    });

    renderItinerary();
    fireEvent.click(screen.getByRole('button', { name: 'Delete Museum' }));

    expect(cardsStore.getSnapshot().byId[cardId]).toBeUndefined();
    expect(screen.queryByRole('heading', { name: 'Museum' })).not.toBeInTheDocument();
  });

  it('calls onCreateCard from the empty-state Add your first card button', () => {
    const { onCreateCard } = renderItinerary();

    fireEvent.click(screen.getByRole('button', { name: 'Add your first card' }));

    expect(onCreateCard).toHaveBeenCalledTimes(1);
  });
});
