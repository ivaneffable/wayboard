import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { Action } from '../types';
import { actionRegistry } from './actionRegistry';

export function useRegisterActions(actions: readonly Action[]): void {
  const latestRef = useRef(actions);

  useEffect(() => {
    latestRef.current = actions;
  });

  const tokensRef = useRef(new Map<string, symbol>());

  useEffect(() => {
    const tokens = new Map<string, symbol>();

    for (const action of latestRef.current) {
      const token = actionRegistry.register({
        id: action.id,
        label: action.label,
        shortcut: action.shortcut,
        enabled: action.enabled,
        run: () => {
          const current = latestRef.current.find((entry) => entry.id === action.id);
          current?.run();
        },
      });
      if (token !== undefined) {
        tokens.set(action.id, token);
      }
    }

    tokensRef.current = tokens;

    return () => {
      for (const [id, token] of tokens) {
        actionRegistry.unregister(id, token);
      }
    };
  }, []);

  useEffect(() => {
    for (const action of latestRef.current) {
      const token = tokensRef.current.get(action.id);
      if (token === undefined) continue;

      actionRegistry.update(
        action.id,
        token,
        {
          label: action.label,
          shortcut: action.shortcut,
          enabled: action.enabled,
        },
        action.run,
      );
    }
  });
}

export function useActions(): readonly Action[] {
  return useSyncExternalStore(actionRegistry.subscribe, actionRegistry.getSnapshot);
}

export function useRunAction(): (id: string) => boolean {
  return actionRegistry.run;
}
