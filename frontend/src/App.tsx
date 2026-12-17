import { useRegisterActions, useShortcutListener } from './actions/useActions';
import { useUndoRedo } from './cards/useCards';

export function App() {
  const { undo, redo, canUndo, canRedo } = useUndoRedo();

  useRegisterActions([
    { id: 'history.undo', label: 'Undo', shortcut: '$mod+z', enabled: canUndo, run: undo },
    {
      id: 'history.redo',
      label: 'Redo',
      shortcut: '$mod+Shift+z',
      enabled: canRedo,
      run: redo,
    },
  ]);
  useShortcutListener();

  return (
    <main>
      <h1>Wayboard</h1>
    </main>
  );
}
