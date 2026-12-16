import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Action } from '../types';

type CapturedBinding = {
  target: unknown;
  map: Record<string, (event: KeyboardEvent) => void>;
  unsubscribe: ReturnType<typeof vi.fn>;
};

const tinykeysState = vi.hoisted(() => {
  const bindings: CapturedBinding[] = [];
  const tinykeys = vi.fn((target: Window, map: Record<string, (event: KeyboardEvent) => void>) => {
    const unsubscribe = vi.fn();
    bindings.push({ target, map, unsubscribe });
    return unsubscribe;
  });
  return { bindings, tinykeys };
});

vi.mock('tinykeys', () => ({
  tinykeys: tinykeysState.tinykeys,
}));

let useRegisterActions: typeof import('./useActions').useRegisterActions;
let useShortcutListener: typeof import('./useShortcutListener').useShortcutListener;

beforeEach(async () => {
  tinykeysState.bindings.length = 0;
  tinykeysState.tinykeys.mockClear();
  vi.resetModules();
  ({ useRegisterActions } = await import('./useActions'));
  ({ useShortcutListener } = await import('./useShortcutListener'));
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

function latestBinding(): CapturedBinding {
  const binding = tinykeysState.bindings.at(-1);
  if (binding === undefined) {
    throw new Error('expected tinykeys to have been called');
  }
  return binding;
}

describe('useShortcutListener', () => {
  it('calls tinykeys with window', () => {
    renderHook(() => useRegisterActions([makeAction({ id: 'a', label: 'A', shortcut: '$mod+z' })]));
    renderHook(() => useShortcutListener());

    expect(tinykeysState.tinykeys).toHaveBeenCalled();
    expect(latestBinding().target).toBe(window);
  });

  it('builds a map from registered shortcuts and omits actions without one', () => {
    renderHook(() =>
      useRegisterActions([
        makeAction({ id: 'a', label: 'A', shortcut: '$mod+z' }),
        makeAction({ id: 'b', label: 'B' }),
        makeAction({ id: 'c', label: 'C', shortcut: '$mod+Shift+z' }),
      ]),
    );
    renderHook(() => useShortcutListener());

    expect(Object.keys(latestBinding().map).sort()).toEqual(['$mod+Shift+z', '$mod+z']);
  });

  it('runs an enabled action and prevents default', () => {
    const run = vi.fn();
    renderHook(() =>
      useRegisterActions([makeAction({ id: 'a', label: 'A', shortcut: '$mod+z', run })]),
    );
    renderHook(() => useShortcutListener());

    const preventDefault = vi.fn();
    latestBinding().map['$mod+z']!({ preventDefault } as unknown as KeyboardEvent);

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('does nothing for a disabled action', () => {
    const run = vi.fn();
    renderHook(() =>
      useRegisterActions([
        makeAction({ id: 'a', label: 'A', shortcut: '$mod+z', enabled: false, run }),
      ]),
    );
    renderHook(() => useShortcutListener());

    const preventDefault = vi.fn();
    latestBinding().map['$mod+z']!({ preventDefault } as unknown as KeyboardEvent);

    expect(preventDefault).not.toHaveBeenCalled();
    expect(run).not.toHaveBeenCalled();
  });

  it('unsubscribes the previous binding and passes a new map when actions change', () => {
    const { unmount: unmountA } = renderHook(() =>
      useRegisterActions([makeAction({ id: 'a', label: 'A', shortcut: '$mod+z' })]),
    );
    renderHook(() => useShortcutListener());

    const firstBinding = latestBinding();
    expect(Object.keys(firstBinding.map)).toEqual(['$mod+z']);

    renderHook(() => useRegisterActions([makeAction({ id: 'b', label: 'B', shortcut: '$mod+y' })]));

    expect(firstBinding.unsubscribe).toHaveBeenCalledTimes(1);
    const secondBinding = latestBinding();
    expect(secondBinding).not.toBe(firstBinding);
    expect(Object.keys(secondBinding.map).sort()).toEqual(['$mod+y', '$mod+z']);

    unmountA();

    expect(secondBinding.unsubscribe).toHaveBeenCalledTimes(1);
    const thirdBinding = latestBinding();
    expect(thirdBinding).not.toBe(secondBinding);
    expect(Object.keys(thirdBinding.map)).toEqual(['$mod+y']);
  });

  it('unsubscribes on unmount', () => {
    renderHook(() => useRegisterActions([makeAction({ id: 'a', label: 'A', shortcut: '$mod+z' })]));
    const { unmount } = renderHook(() => useShortcutListener());

    const binding = latestBinding();
    unmount();

    expect(binding.unsubscribe).toHaveBeenCalledTimes(1);
  });
});
