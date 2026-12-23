import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Action } from '../../actions';

let ActionToolbar: typeof import('./index').ActionToolbar;
let useRegisterActions: typeof import('../../actions').useRegisterActions;

beforeEach(async () => {
  vi.resetModules();
  ({ ActionToolbar } = await import('./index'));
  ({ useRegisterActions } = await import('../../actions'));
});

afterEach(() => {
  vi.restoreAllMocks();
});

function makeAction(overrides: Partial<Action> & Pick<Action, 'id' | 'label'>): Action {
  return {
    run: vi.fn(),
    ...overrides,
  };
}

function Probe({ actions }: { actions: readonly Action[] }) {
  useRegisterActions(actions);
  return <ActionToolbar />;
}

function toolbarButtons() {
  return within(screen.getByRole('complementary', { name: 'Workspace actions' })).getAllByRole(
    'button',
  );
}

describe('ActionToolbar', () => {
  it('renders New card, Undo, and Redo in that order with the registered labels', () => {
    render(
      <Probe
        actions={[
          makeAction({ id: 'card.create', label: 'New card' }),
          makeAction({ id: 'history.undo', label: 'Undo' }),
          makeAction({ id: 'history.redo', label: 'Redo' }),
        ]}
      />,
    );

    expect(toolbarButtons().map((button) => button.getAttribute('aria-label'))).toEqual([
      'New card',
      'Undo',
      'Redo',
    ]);
  });

  it('disables an action with enabled false and enables one without enabled', () => {
    render(
      <Probe
        actions={[
          makeAction({ id: 'card.create', label: 'New card' }),
          makeAction({ id: 'history.undo', label: 'Undo', enabled: false }),
          makeAction({ id: 'history.redo', label: 'Redo' }),
        ]}
      />,
    );

    expect(screen.getByRole('button', { name: 'New card' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Redo' })).toBeEnabled();
  });

  it('omits New card when card.create is disabled and still shows Undo and Redo', () => {
    render(
      <Probe
        actions={[
          makeAction({ id: 'card.create', label: 'New card', enabled: false }),
          makeAction({ id: 'history.undo', label: 'Undo' }),
          makeAction({ id: 'history.redo', label: 'Redo' }),
        ]}
      />,
    );

    expect(screen.queryByRole('button', { name: 'New card' })).not.toBeInTheDocument();
    expect(toolbarButtons().map((button) => button.getAttribute('aria-label'))).toEqual([
      'Undo',
      'Redo',
    ]);
  });

  it('runs an enabled action on click and ignores a disabled one', () => {
    const createRun = vi.fn();
    const undoRun = vi.fn();

    render(
      <Probe
        actions={[
          makeAction({ id: 'card.create', label: 'New card', run: createRun }),
          makeAction({ id: 'history.undo', label: 'Undo', enabled: false, run: undoRun }),
          makeAction({ id: 'history.redo', label: 'Redo' }),
        ]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'New card' }));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));

    expect(createRun).toHaveBeenCalledTimes(1);
    expect(undoRun).not.toHaveBeenCalled();
  });
});
