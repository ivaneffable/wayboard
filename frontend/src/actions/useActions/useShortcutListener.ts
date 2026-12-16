import { useEffect } from 'react';
import { tinykeys } from 'tinykeys';
import { actionRegistry } from './actionRegistry';
import { useActions } from './useActions';

export function useShortcutListener(): void {
  const actions = useActions();

  useEffect(() => {
    const map: Record<string, (event: KeyboardEvent) => void> = {};

    for (const action of actions) {
      if (action.shortcut === undefined) continue;

      const { id, shortcut } = action;
      map[shortcut] = (event) => {
        const current = actionRegistry.getSnapshot().find((entry) => entry.id === id);
        if (current === undefined) return;
        if ((current.enabled ?? true) === false) return;

        event.preventDefault();
        actionRegistry.run(id);
      };
    }

    return tinykeys(window, map);
  }, [actions]);
}
