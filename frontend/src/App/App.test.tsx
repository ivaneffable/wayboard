import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let App: typeof import('./App').App;
let cardsHistory: typeof import('../cards/useCards/cardsHistory').cardsHistory;
let cardsStore: typeof import('../cards/useCards/cardsStore').cardsStore;
let useCardActions: typeof import('../cards').useCardActions;
let useRunAction: typeof import('../actions').useRunAction;

beforeEach(async () => {
  vi.resetModules();
  ({ App } = await import('./App'));
  ({ cardsHistory } = await import('../cards/useCards/cardsHistory'));
  ({ cardsStore } = await import('../cards/useCards/cardsStore'));
  ({ useCardActions } = await import('../cards'));
  ({ useRunAction } = await import('../actions'));
});

function pressModZ(
  target: Document | Element | Window = window,
  options: { shift?: boolean } = {},
) {
  return fireEvent.keyDown(target, {
    key: 'z',
    code: 'KeyZ',
    ctrlKey: true,
    shiftKey: options.shift ?? false,
  });
}

function getViewButton(name: 'Board' | 'Itinerary') {
  return screen.getByRole('button', { name });
}

describe('App', () => {
  it('renders the Wayboard heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Wayboard' })).toBeInTheDocument();
  });

  it('restores a deleted card with Ctrl+Z', () => {
    render(<App />);

    let cardId: string;
    act(() => {
      const card = cardsHistory.createCard({ title: 'Airport' });
      cardId = card.id;
      cardsHistory.deleteCard(cardId);
    });

    expect(cardsStore.getSnapshot().byId[cardId!]).toBeUndefined();

    act(() => {
      pressModZ();
    });

    expect(cardsStore.getSnapshot().byId[cardId!]?.title).toBe('Airport');
  });

  it('redoes an undone deletion with Ctrl+Shift+Z', () => {
    render(<App />);

    let cardId: string;
    act(() => {
      const card = cardsHistory.createCard({ title: 'Airport' });
      cardId = card.id;
      cardsHistory.deleteCard(cardId);
    });

    act(() => {
      pressModZ();
    });

    expect(cardsStore.getSnapshot().byId[cardId!]?.title).toBe('Airport');

    act(() => {
      pressModZ(window, { shift: true });
    });

    expect(cardsStore.getSnapshot().byId[cardId!]).toBeUndefined();
  });

  it('does nothing and does not prevent default when there is nothing to undo', () => {
    render(<App />);

    const before = cardsStore.getSnapshot();

    let prevented = false;
    act(() => {
      const event = new KeyboardEvent('keydown', {
        key: 'z',
        code: 'KeyZ',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      });
      prevented = !window.dispatchEvent(event) || event.defaultPrevented;
    });

    expect(prevented).toBe(false);
    expect(cardsStore.getSnapshot()).toBe(before);
  });

  it('does not undo when Ctrl+Z is pressed inside an input', () => {
    const { container } = render(
      <>
        <App />
        <input aria-label="notes" />
      </>,
    );

    let cardId: string;
    act(() => {
      const card = cardsHistory.createCard({ title: 'Airport' });
      cardId = card.id;
      cardsHistory.deleteCard(cardId);
    });

    expect(cardsStore.getSnapshot().byId[cardId!]).toBeUndefined();

    const input = container.querySelector('input');
    expect(input).not.toBeNull();

    act(() => {
      pressModZ(input!);
    });

    expect(cardsStore.getSnapshot().byId[cardId!]).toBeUndefined();
  });

  it('shows Board by default and does not mount Itinerary', () => {
    render(<App />);

    expect(screen.getByRole('region', { name: 'Board' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Itinerary' })).not.toBeInTheDocument();
    expect(getViewButton('Board')).toHaveAttribute('aria-pressed', 'true');
    expect(getViewButton('Itinerary')).toHaveAttribute('aria-pressed', 'false');
  });

  it('switches to Itinerary and back through the header buttons', () => {
    render(<App />);

    fireEvent.click(getViewButton('Itinerary'));

    expect(screen.getByRole('region', { name: 'Itinerary' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Board' })).not.toBeInTheDocument();
    expect(getViewButton('Itinerary')).toHaveAttribute('aria-pressed', 'true');
    expect(getViewButton('Board')).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(getViewButton('Board'));

    expect(screen.getByRole('region', { name: 'Board' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Itinerary' })).not.toBeInTheDocument();
    expect(getViewButton('Board')).toHaveAttribute('aria-pressed', 'true');
    expect(getViewButton('Itinerary')).toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps the active view when its switcher button is clicked', () => {
    render(<App />);

    fireEvent.click(getViewButton('Board'));

    expect(screen.getByRole('region', { name: 'Board' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Itinerary' })).not.toBeInTheDocument();
    expect(getViewButton('Board')).toHaveAttribute('aria-pressed', 'true');
  });

  it('switches views through view.board and view.itinerary actions', () => {
    render(<App />);
    const { result } = renderHook(() => useRunAction());

    let switched: boolean | undefined;
    act(() => {
      switched = result.current('view.itinerary');
    });

    expect(switched).toBe(true);
    expect(screen.getByRole('region', { name: 'Itinerary' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Board' })).not.toBeInTheDocument();

    let activeViewResult: boolean | undefined;
    act(() => {
      activeViewResult = result.current('view.itinerary');
    });
    expect(activeViewResult).toBe(false);
    expect(screen.getByRole('region', { name: 'Itinerary' })).toBeInTheDocument();

    act(() => {
      switched = result.current('view.board');
    });

    expect(switched).toBe(true);
    expect(screen.getByRole('region', { name: 'Board' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Itinerary' })).not.toBeInTheDocument();

    act(() => {
      activeViewResult = result.current('view.board');
    });
    expect(activeViewResult).toBe(false);
    expect(screen.getByRole('region', { name: 'Board' })).toBeInTheDocument();
  });

  it('shows a seeded card in both Board and Itinerary views', () => {
    const { createCard } = useCardActions();

    act(() => {
      createCard({ title: 'Museum', dayIndex: 0 });
    });

    render(<App />);

    expect(screen.getByRole('region', { name: 'Board' }).textContent).toContain('Museum');

    fireEvent.click(getViewButton('Itinerary'));

    expect(screen.getByRole('region', { name: 'Itinerary' }).textContent).toContain('Museum');
  });

  it('shows the Workspace actions dock with New card, Undo and Redo, Undo and Redo disabled on load', () => {
    render(<App />);

    const dock = screen.getByRole('complementary', { name: 'Workspace actions' });
    expect(
      within(dock)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['New card', 'Undo', 'Redo']);
    expect(within(dock).getByRole('button', { name: 'New card' })).toBeEnabled();
    expect(within(dock).getByRole('button', { name: 'Undo' })).toBeDisabled();
    expect(within(dock).getByRole('button', { name: 'Redo' })).toBeDisabled();
  });

  it('opens the Create dialog from the empty-state Add your first card button', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Add your first card' }));

    expect(screen.getByRole('dialog', { name: 'New card' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'New card' })).toBeInTheDocument();
  });

  it('creates, edits, deletes, and restores a card through the toolbar', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'New card' }));
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Senso-ji Temple' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next day' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create card' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const createdCard = screen.getByRole('heading', { name: 'Senso-ji Temple' }).closest('li');
    expect(createdCard).not.toBeNull();
    expect(Number.parseFloat(createdCard!.style.left)).toBeGreaterThanOrEqual(40);
    expect(Number.parseFloat(createdCard!.style.top)).toBeGreaterThanOrEqual(40);
    expect(screen.getByRole('region', { name: 'Board' }).textContent).toContain('Day 1');

    fireEvent.click(getViewButton('Itinerary'));

    const itinerary = screen.getByRole('region', { name: 'Itinerary' });
    expect(itinerary.textContent).toContain('Senso-ji Temple');
    expect(within(itinerary).getByRole('heading', { name: 'Day 1' })).toBeInTheDocument();

    fireEvent.click(getViewButton('Board'));
    fireEvent.click(screen.getByRole('button', { name: 'Edit Senso-ji Temple' }));

    expect(screen.getByRole('dialog', { name: 'Edit card' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Museum' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next day' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Board' }).textContent).toContain('Museum');
    expect(screen.getByRole('region', { name: 'Board' }).textContent).toContain('Day 2');
    expect(screen.queryByRole('heading', { name: 'Senso-ji Temple' })).not.toBeInTheDocument();

    fireEvent.click(getViewButton('Itinerary'));

    const editedItinerary = screen.getByRole('region', { name: 'Itinerary' });
    expect(editedItinerary.textContent).toContain('Museum');
    expect(within(editedItinerary).getByRole('heading', { name: 'Day 2' })).toBeInTheDocument();
    expect(
      within(editedItinerary).queryByRole('heading', { name: 'Day 1' }),
    ).not.toBeInTheDocument();

    fireEvent.click(getViewButton('Board'));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Museum' }));

    expect(screen.queryByRole('heading', { name: 'Museum' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

    expect(screen.getByRole('heading', { name: 'Museum' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Redo' }));

    expect(screen.queryByRole('heading', { name: 'Museum' })).not.toBeInTheDocument();
  });

  it('shows New card on the Board toolbar and hides it on the Itinerary', () => {
    render(<App />);

    const dock = screen.getByRole('complementary', { name: 'Workspace actions' });
    expect(within(dock).getByRole('button', { name: 'New card' })).toBeInTheDocument();

    fireEvent.click(getViewButton('Itinerary'));

    const itineraryDock = screen.getByRole('complementary', { name: 'Workspace actions' });
    expect(
      within(itineraryDock).queryByRole('button', { name: 'New card' }),
    ).not.toBeInTheDocument();
    expect(
      within(itineraryDock)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Undo', 'Redo']);
  });

  it('switches to the Board from the Itinerary empty-state Go to Board button', () => {
    render(<App />);

    fireEvent.click(getViewButton('Itinerary'));

    expect(screen.getByRole('region', { name: 'Itinerary' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Go to Board' }));

    expect(screen.getByRole('region', { name: 'Board' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Itinerary' })).not.toBeInTheDocument();
    expect(getViewButton('Board')).toHaveAttribute('aria-pressed', 'true');
  });

  it('places new Board cards as a deck and undoes the last create', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'New card' }));
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'First stop' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create card' }));

    const firstCard = screen.getByRole('heading', { name: 'First stop' }).closest('li');
    expect(firstCard).not.toBeNull();
    expect(Number.parseFloat(firstCard!.style.left)).toBe(40);
    expect(Number.parseFloat(firstCard!.style.top)).toBe(40);
    expect(Number.parseFloat(firstCard!.style.zIndex)).toBe(1);

    fireEvent.click(screen.getByRole('button', { name: 'New card' }));
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Second stop' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create card' }));

    const secondCard = screen.getByRole('heading', { name: 'Second stop' }).closest('li');
    expect(secondCard).not.toBeNull();
    expect(Number.parseFloat(secondCard!.style.left)).toBe(40);
    expect(Number.parseFloat(secondCard!.style.top)).toBe(90);
    expect(Number.parseFloat(secondCard!.style.zIndex)).toBeGreaterThan(
      Number.parseFloat(firstCard!.style.zIndex),
    );

    const snapshot = cardsStore.getSnapshot();
    const first = snapshot.allIds
      .map((id) => snapshot.byId[id])
      .find((card) => card?.title === 'First stop');
    const second = snapshot.allIds
      .map((id) => snapshot.byId[id])
      .find((card) => card?.title === 'Second stop');
    expect(first).toMatchObject({ x: 40, y: 40, zIndex: 1 });
    expect(second).toMatchObject({ x: 40, y: 90, zIndex: 2 });
    expect(second!.zIndex).toBeGreaterThan(first!.zIndex);

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

    expect(screen.queryByRole('heading', { name: 'Second stop' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'First stop' })).toBeInTheDocument();
    expect(cardsStore.getSnapshot().allIds).toHaveLength(1);
  });

  it('edits and deletes a card from the Itinerary', () => {
    const { createCard } = useCardActions();

    act(() => {
      createCard({ title: 'Museum', dayIndex: 0 });
    });

    render(<App />);
    fireEvent.click(getViewButton('Itinerary'));

    fireEvent.click(screen.getByRole('button', { name: 'Edit Museum' }));

    expect(screen.getByRole('dialog', { name: 'Edit card' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Gallery' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Gallery' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Itinerary' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Gallery' }));

    expect(screen.queryByRole('heading', { name: 'Gallery' })).not.toBeInTheDocument();
  });

  it('hides New card on the Itinerary and ignores card.create', () => {
    render(<App />);
    const { result } = renderHook(() => useRunAction());

    fireEvent.click(getViewButton('Itinerary'));

    const dock = screen.getByRole('complementary', { name: 'Workspace actions' });
    expect(within(dock).queryByRole('button', { name: 'New card' })).not.toBeInTheDocument();

    const before = cardsStore.getSnapshot();
    let created: boolean | undefined;
    act(() => {
      created = result.current('card.create');
    });

    expect(created).toBe(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(cardsStore.getSnapshot()).toBe(before);
  });
});
