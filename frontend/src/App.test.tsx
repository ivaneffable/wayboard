import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let App: typeof import('./App').App;
let cardsHistory: typeof import('./cards/useCards/cardsHistory').cardsHistory;
let cardsStore: typeof import('./cards/useCards/cardsStore').cardsStore;
let useCardActions: typeof import('./cards/useCards').useCardActions;
let useRunAction: typeof import('./actions/useActions').useRunAction;

beforeEach(async () => {
  vi.resetModules();
  ({ App } = await import('./App'));
  ({ cardsHistory } = await import('./cards/useCards/cardsHistory'));
  ({ cardsStore } = await import('./cards/useCards/cardsStore'));
  ({ useCardActions } = await import('./cards/useCards'));
  ({ useRunAction } = await import('./actions/useActions'));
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
});
