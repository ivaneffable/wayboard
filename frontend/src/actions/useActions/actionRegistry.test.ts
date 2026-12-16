import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Action } from '../types';
import { createActionRegistry } from './actionRegistry';

function makeAction(overrides: Partial<Action> & Pick<Action, 'id' | 'label'>): Action {
  return {
    run: vi.fn(),
    ...overrides,
  };
}

describe('createActionRegistry', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('adds registered actions to the snapshot in registration order', () => {
    const registry = createActionRegistry();
    const first = makeAction({ id: 'a', label: 'A' });
    const second = makeAction({ id: 'b', label: 'B' });

    registry.register(first);
    registry.register(second);

    const snapshot = registry.getSnapshot();
    expect(snapshot.map((action) => action.id)).toEqual(['a', 'b']);
    expect(snapshot[0]!.label).toBe('A');
    expect(snapshot[1]!.label).toBe('B');
  });

  it('returns the same snapshot reference when nothing changed', () => {
    const registry = createActionRegistry();
    registry.register(makeAction({ id: 'a', label: 'A' }));

    const first = registry.getSnapshot();
    const second = registry.getSnapshot();

    expect(second).toBe(first);
  });

  it('ignores a duplicate id, keeps the first registration, and errors in dev', () => {
    const registry = createActionRegistry();
    const ownerRun = vi.fn();
    const duplicateRun = vi.fn();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const ownerToken = registry.register(makeAction({ id: 'dup', label: 'Owner', run: ownerRun }));
    const rejectedToken = registry.register(
      makeAction({ id: 'dup', label: 'Duplicate', run: duplicateRun }),
    );

    expect(ownerToken).toBeTypeOf('symbol');
    expect(rejectedToken).toBeUndefined();

    const snapshot = registry.getSnapshot();
    expect(snapshot).toHaveLength(1);
    expect(snapshot[0]!.label).toBe('Owner');

    expect(errorSpy).toHaveBeenCalled();
    expect(
      errorSpy.mock.calls.some((args) =>
        args.some((arg) => typeof arg === 'string' && arg.includes('dup')),
      ),
    ).toBe(true);

    expect(registry.run('dup')).toBe(true);
    expect(ownerRun).toHaveBeenCalledTimes(1);
    expect(duplicateRun).not.toHaveBeenCalled();
  });

  it('allows an id to be registered again after its owner unregisters', () => {
    const registry = createActionRegistry();
    const firstToken = registry.register(makeAction({ id: 'reuse', label: 'First' }));

    expect(firstToken).toBeTypeOf('symbol');
    registry.unregister('reuse', firstToken!);
    expect(registry.getSnapshot()).toHaveLength(0);

    const secondToken = registry.register(makeAction({ id: 'reuse', label: 'Second' }));
    expect(secondToken).toBeTypeOf('symbol');
    expect(registry.getSnapshot()[0]!.label).toBe('Second');
  });

  it("does not remove the owner when unregistering a rejected registration's token", () => {
    const registry = createActionRegistry();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const ownerToken = registry.register(makeAction({ id: 'keep', label: 'Owner' }));
    const rejectedToken = registry.register(makeAction({ id: 'keep', label: 'Rejected' }));

    expect(ownerToken).toBeTypeOf('symbol');
    expect(rejectedToken).toBeUndefined();

    // A rejected registrant has no ownership token; an unrelated symbol must not remove the owner.
    registry.unregister('keep', Symbol('rejected'));

    expect(registry.getSnapshot()).toHaveLength(1);
    expect(registry.getSnapshot()[0]!.label).toBe('Owner');
  });

  it('update replaces changed label, shortcut, and enabled and notifies', () => {
    const registry = createActionRegistry();
    const listener = vi.fn();
    registry.subscribe(listener);

    const token = registry.register(
      makeAction({ id: 'edit', label: 'Old', shortcut: '$mod+a', enabled: true }),
    );
    expect(token).toBeTypeOf('symbol');
    listener.mockClear();

    const before = registry.getSnapshot();
    registry.update('edit', token!, { label: 'New', shortcut: '$mod+b', enabled: false }, vi.fn());

    const after = registry.getSnapshot();
    expect(after).not.toBe(before);
    expect(after[0]).toMatchObject({
      id: 'edit',
      label: 'New',
      shortcut: '$mod+b',
      enabled: false,
    });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('update with unchanged display keeps the snapshot reference and does not notify', () => {
    const registry = createActionRegistry();
    const listener = vi.fn();
    registry.subscribe(listener);

    const token = registry.register(
      makeAction({ id: 'same', label: 'Same', shortcut: '$mod+s', enabled: true }),
    );
    listener.mockClear();

    const before = registry.getSnapshot();
    registry.update('same', token!, { label: 'Same', shortcut: '$mod+s', enabled: true }, vi.fn());

    expect(registry.getSnapshot()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
  });

  it('update with a new run alone does not notify but run calls the latest', () => {
    const registry = createActionRegistry();
    const listener = vi.fn();
    registry.subscribe(listener);

    const firstRun = vi.fn();
    const secondRun = vi.fn();
    const token = registry.register(makeAction({ id: 'run-only', label: 'Run', run: firstRun }));
    listener.mockClear();

    const before = registry.getSnapshot();
    registry.update(
      'run-only',
      token!,
      { label: 'Run', shortcut: undefined, enabled: undefined },
      secondRun,
    );

    expect(registry.getSnapshot()).toBe(before);
    expect(listener).not.toHaveBeenCalled();

    expect(registry.run('run-only')).toBe(true);
    expect(firstRun).not.toHaveBeenCalled();
    expect(secondRun).toHaveBeenCalledTimes(1);
  });

  it('update with omitted shortcut clears a previous shortcut', () => {
    const registry = createActionRegistry();
    const token = registry.register(
      makeAction({ id: 'clear-shortcut', label: 'Clear', shortcut: '$mod+x' }),
    );

    registry.update(
      'clear-shortcut',
      token!,
      { label: 'Clear', shortcut: undefined, enabled: undefined },
      vi.fn(),
    );

    expect(registry.getSnapshot()[0]!.shortcut).toBeUndefined();
  });

  it('update ignores a wrong or missing token', () => {
    const registry = createActionRegistry();
    const listener = vi.fn();
    registry.subscribe(listener);

    const token = registry.register(makeAction({ id: 'owned', label: 'Owner' }));
    listener.mockClear();
    const before = registry.getSnapshot();

    registry.update(
      'owned',
      Symbol('wrong'),
      { label: 'Hijacked', shortcut: undefined, enabled: undefined },
      vi.fn(),
    );
    registry.update(
      'missing',
      token!,
      { label: 'Ghost', shortcut: undefined, enabled: undefined },
      vi.fn(),
    );

    expect(registry.getSnapshot()).toBe(before);
    expect(registry.getSnapshot()[0]!.label).toBe('Owner');
    expect(listener).not.toHaveBeenCalled();
  });

  it('run returns true and calls the latest run for an enabled action', () => {
    const registry = createActionRegistry();
    const run = vi.fn();
    registry.register(makeAction({ id: 'go', label: 'Go', enabled: true, run }));

    expect(registry.run('go')).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('run returns false without calling when enabled is false', () => {
    const registry = createActionRegistry();
    const run = vi.fn();
    registry.register(makeAction({ id: 'stop', label: 'Stop', enabled: false, run }));

    expect(registry.run('stop')).toBe(false);
    expect(run).not.toHaveBeenCalled();
  });

  it('run treats omitted enabled as enabled', () => {
    const registry = createActionRegistry();
    const run = vi.fn();
    registry.register(makeAction({ id: 'default', label: 'Default', run }));

    expect(registry.run('default')).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('run returns false for an unknown id', () => {
    const registry = createActionRegistry();

    expect(registry.run('unknown')).toBe(false);
  });
});
