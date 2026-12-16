import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let App: typeof import('./App').App;
let cardsHistory: typeof import('./cards/useCards/cardsHistory').cardsHistory;
let cardsStore: typeof import('./cards/useCards/cardsStore').cardsStore;

beforeEach(async () => {
  vi.resetModules();
  ({ App } = await import('./App'));
  ({ cardsHistory } = await import('./cards/useCards/cardsHistory'));
  ({ cardsStore } = await import('./cards/useCards/cardsStore'));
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
});
