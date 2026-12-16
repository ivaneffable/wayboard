import type { Action } from '../types';

type ActionDisplay = Pick<Action, 'label' | 'shortcut' | 'enabled'>;

type RegisteredAction = {
  token: symbol;
  action: Action; // snapshot entry; run is a stable wrapper
  latest: { run: () => void };
};

export type ActionRegistry = {
  register: (action: Action) => symbol | undefined; // undefined = rejected duplicate
  update: (id: string, token: symbol, display: ActionDisplay, nextRun: () => void) => void;
  unregister: (id: string, token: symbol) => void;
  run: (id: string) => boolean;
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => readonly Action[];
};

export function createActionRegistry(): ActionRegistry {
  const byId = new Map<string, RegisteredAction>();
  let snapshot: readonly Action[] = [];
  const listeners = new Set<() => void>();

  function notify(): void {
    for (const listener of [...listeners]) {
      listener();
    }
  }

  function rebuildSnapshot(): void {
    snapshot = [...byId.values()].map((registered) => registered.action);
  }

  function getSnapshot(): readonly Action[] {
    return snapshot;
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      listeners.delete(listener);
    };
  }

  function register(action: Action): symbol | undefined {
    if (byId.has(action.id)) {
      if (import.meta.env.DEV) {
        console.error(`Action id "${action.id}" is already registered`);
      }
      return undefined;
    }

    const token = Symbol(action.id);
    const latest = { run: action.run };
    const registered: RegisteredAction = {
      token,
      latest,
      action: {
        id: action.id,
        label: action.label,
        shortcut: action.shortcut,
        enabled: action.enabled,
        run: () => registered.latest.run(),
      },
    };

    byId.set(action.id, registered);
    rebuildSnapshot();
    notify();
    return token;
  }

  function update(id: string, token: symbol, display: ActionDisplay, nextRun: () => void): void {
    const registered = byId.get(id);
    if (!registered || registered.token !== token) return;

    registered.latest.run = nextRun;

    const { action } = registered;
    const labelChanged = !Object.is(action.label, display.label);
    const shortcutChanged = !Object.is(action.shortcut, display.shortcut);
    const enabledChanged = !Object.is(action.enabled, display.enabled);

    if (!labelChanged && !shortcutChanged && !enabledChanged) return;

    registered.action = {
      id: action.id,
      label: display.label,
      shortcut: display.shortcut,
      enabled: display.enabled,
      run: action.run,
    };
    rebuildSnapshot();
    notify();
  }

  function unregister(id: string, token: symbol): void {
    const registered = byId.get(id);
    if (!registered || registered.token !== token) return;

    byId.delete(id);
    rebuildSnapshot();
    notify();
  }

  function run(id: string): boolean {
    const registered = byId.get(id);
    if (!registered) return false;
    if ((registered.action.enabled ?? true) === false) return false;

    registered.latest.run();
    return true;
  }

  return { register, update, unregister, run, subscribe, getSnapshot };
}

export const actionRegistry = createActionRegistry();
