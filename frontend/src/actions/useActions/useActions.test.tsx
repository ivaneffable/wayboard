import { act, renderHook } from '@testing-library/react';
import { StrictMode, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Action } from '../types';

let actionRegistry: typeof import('./actionRegistry').actionRegistry;
let barrel: typeof import('./index');
let useActions: typeof import('./useActions').useActions;
let useRegisterActions: typeof import('./useActions').useRegisterActions;
let useRunAction: typeof import('./useActions').useRunAction;

beforeEach(async () => {
  vi.resetModules();
  barrel = await import('./index');
  ({ actionRegistry } = await import('./actionRegistry'));
  ({ useActions, useRegisterActions, useRunAction } = await import('./useActions'));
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

describe('useRegisterActions', () => {
  it('registers actions on mount', () => {
    const actions = [makeAction({ id: 'a', label: 'A' }), makeAction({ id: 'b', label: 'B' })];

    renderHook(() => useRegisterActions(actions));

    expect(actionRegistry.getSnapshot().map((action) => action.id)).toEqual(['a', 'b']);
  });

  it('unregisters actions on unmount', () => {
    const actions = [makeAction({ id: 'a', label: 'A' })];
    const { unmount } = renderHook(() => useRegisterActions(actions));

    expect(actionRegistry.getSnapshot()).toHaveLength(1);

    unmount();

    expect(actionRegistry.getSnapshot()).toHaveLength(0);
    expect(actionRegistry.run('a')).toBe(false);
  });

  it('calls the latest run after a re-render with a new closure', () => {
    const firstRun = vi.fn();
    const secondRun = vi.fn();

    const { rerender } = renderHook(({ actions }) => useRegisterActions(actions), {
      initialProps: {
        actions: [makeAction({ id: 'a', label: 'A', run: firstRun })],
      },
    });

    rerender({
      actions: [makeAction({ id: 'a', label: 'A', run: secondRun })],
    });

    expect(actionRegistry.run('a')).toBe(true);
    expect(firstRun).not.toHaveBeenCalled();
    expect(secondRun).toHaveBeenCalledTimes(1);
  });

  it('pushes enabled and label changes to the registry', () => {
    const { rerender } = renderHook(({ actions }) => useRegisterActions(actions), {
      initialProps: {
        actions: [makeAction({ id: 'a', label: 'Old', enabled: false })],
      },
    });

    expect(actionRegistry.getSnapshot()[0]).toMatchObject({
      id: 'a',
      label: 'Old',
      enabled: false,
    });

    rerender({
      actions: [makeAction({ id: 'a', label: 'New', enabled: true })],
    });

    expect(actionRegistry.getSnapshot()[0]).toMatchObject({
      id: 'a',
      label: 'New',
      enabled: true,
    });
  });

  it('ignores a duplicate id from a second component', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const ownerRun = vi.fn();
    const duplicateRun = vi.fn();

    renderHook(() =>
      useRegisterActions([makeAction({ id: 'dup', label: 'Owner', run: ownerRun })]),
    );
    renderHook(() =>
      useRegisterActions([makeAction({ id: 'dup', label: 'Duplicate', run: duplicateRun })]),
    );

    expect(actionRegistry.getSnapshot()).toHaveLength(1);
    expect(actionRegistry.getSnapshot()[0]!.label).toBe('Owner');
    expect(errorSpy).toHaveBeenCalled();
    expect(
      errorSpy.mock.calls.some((args) =>
        args.some((arg) => typeof arg === 'string' && arg.includes('dup')),
      ),
    ).toBe(true);

    expect(actionRegistry.run('dup')).toBe(true);
    expect(ownerRun).toHaveBeenCalledTimes(1);
    expect(duplicateRun).not.toHaveBeenCalled();
  });

  it('logs no duplicate error under StrictMode double-mounting', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    function StrictWrapper({ children }: { children: ReactNode }) {
      return <StrictMode>{children}</StrictMode>;
    }

    renderHook(() => useRegisterActions([makeAction({ id: 'strict', label: 'Strict' })]), {
      wrapper: StrictWrapper,
    });

    expect(actionRegistry.getSnapshot().map((action) => action.id)).toEqual(['strict']);
    expect(
      errorSpy.mock.calls.some((args) =>
        args.some(
          (arg) =>
            typeof arg === 'string' &&
            arg.includes('strict') &&
            arg.toLowerCase().includes('already registered'),
        ),
      ),
    ).toBe(false);
  });
});

describe('useActions', () => {
  it('re-renders when an action is registered', () => {
    let renders = 0;
    const { result } = renderHook(() => {
      renders++;
      return useActions();
    });

    expect(result.current).toEqual([]);
    const rendersBefore = renders;

    renderHook(() => useRegisterActions([makeAction({ id: 'a', label: 'A' })]));

    expect(renders).toBeGreaterThan(rendersBefore);
    expect(result.current.map((action) => action.id)).toEqual(['a']);
  });

  it('re-renders when an action is removed', () => {
    const { unmount } = renderHook(() => useRegisterActions([makeAction({ id: 'a', label: 'A' })]));

    let renders = 0;
    const { result } = renderHook(() => {
      renders++;
      return useActions();
    });

    expect(result.current).toHaveLength(1);
    const rendersBefore = renders;

    unmount();

    expect(renders).toBeGreaterThan(rendersBefore);
    expect(result.current).toEqual([]);
  });

  it('re-renders when enabled changes', () => {
    const { rerender } = renderHook(({ actions }) => useRegisterActions(actions), {
      initialProps: {
        actions: [makeAction({ id: 'a', label: 'A', enabled: false })],
      },
    });

    let renders = 0;
    const { result } = renderHook(() => {
      renders++;
      return useActions();
    });

    expect(result.current[0]?.enabled).toBe(false);
    const rendersBefore = renders;

    rerender({
      actions: [makeAction({ id: 'a', label: 'A', enabled: true })],
    });

    expect(renders).toBeGreaterThan(rendersBefore);
    expect(result.current[0]?.enabled).toBe(true);
  });

  it('does not re-render on an unchanged re-render of the registering component', () => {
    const { rerender } = renderHook(({ actions }) => useRegisterActions(actions), {
      initialProps: {
        actions: [makeAction({ id: 'a', label: 'A', enabled: true })],
      },
    });

    let renders = 0;
    const { result } = renderHook(() => {
      renders++;
      return useActions();
    });

    const listBefore = result.current;
    const rendersBefore = renders;

    rerender({
      actions: [makeAction({ id: 'a', label: 'A', enabled: true, run: vi.fn() })],
    });

    expect(renders).toBe(rendersBefore);
    expect(result.current).toBe(listBefore);
  });

  it('returns the same list reference when nothing changed', () => {
    renderHook(() => useRegisterActions([makeAction({ id: 'a', label: 'A' })]));

    const { result, rerender } = renderHook(() => useActions());
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });
});

describe('useRunAction', () => {
  it('runs a registered action by id', () => {
    const run = vi.fn();
    renderHook(() => useRegisterActions([makeAction({ id: 'a', label: 'A', run })]));

    const { result } = renderHook(() => useRunAction());

    let ran: boolean | undefined;
    act(() => {
      ran = result.current('a');
    });

    expect(ran).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('returns false for a disabled action without calling run', () => {
    const run = vi.fn();
    renderHook(() =>
      useRegisterActions([makeAction({ id: 'a', label: 'A', enabled: false, run })]),
    );

    const { result } = renderHook(() => useRunAction());

    expect(result.current('a')).toBe(false);
    expect(run).not.toHaveBeenCalled();
  });

  it('returns false for an unknown id', () => {
    const { result } = renderHook(() => useRunAction());

    expect(result.current('missing')).toBe(false);
  });

  it('keeps a stable reference across re-renders', () => {
    const { result, rerender } = renderHook(() => useRunAction());
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });
});

describe('useActions barrel', () => {
  it('exports only the public hooks', () => {
    expect(Object.keys(barrel).sort()).toEqual([
      'useActions',
      'useRegisterActions',
      'useRunAction',
      'useShortcutListener',
    ]);
    expect(barrel).not.toHaveProperty('actionRegistry');
    expect(barrel).not.toHaveProperty('createActionRegistry');
  });
});
