import { useState } from 'react';
import { useRegisterActions, useShortcutListener } from './actions/useActions';
import { BoardView } from './board';
import { useUndoRedo } from './cards/useCards';
import { ItineraryView } from './itinerary';
import './App.css';

export function App() {
  const [activeView, setActiveView] = useState<'board' | 'itinerary'>('board');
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
    {
      id: 'view.board',
      label: 'Switch to Board',
      enabled: activeView !== 'board',
      run: () => setActiveView('board'),
    },
    {
      id: 'view.itinerary',
      label: 'Switch to Itinerary',
      enabled: activeView !== 'itinerary',
      run: () => setActiveView('itinerary'),
    },
  ]);
  useShortcutListener();

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-brand">Wayboard</h1>
        <nav aria-label="Workspace view" className="view-switcher">
          <button
            type="button"
            aria-pressed={activeView === 'board'}
            onClick={() => setActiveView('board')}
          >
            Board
          </button>
          <button
            type="button"
            aria-pressed={activeView === 'itinerary'}
            onClick={() => setActiveView('itinerary')}
          >
            Itinerary
          </button>
        </nav>
        <div className="app-header-actions" />
      </header>
      <main className="app-main">{activeView === 'board' ? <BoardView /> : <ItineraryView />}</main>
    </div>
  );
}
