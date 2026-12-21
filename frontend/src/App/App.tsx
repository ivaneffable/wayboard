import { useState } from 'react';
import { ActionToolbar } from './ActionToolbar';
import { useRegisterActions, useShortcutListener } from '../actions';
import { BoardView } from './BoardView';
import { CardDialog } from './CardDialog';
import { useUndoRedo } from '../cards';
import { ItineraryView } from './ItineraryView';
import './App.css';

type DialogState = null | { mode: 'create' } | { mode: 'edit'; cardId: string };

export function App() {
  const [activeView, setActiveView] = useState<'board' | 'itinerary'>('board');
  const [dialogState, setDialogState] = useState<DialogState>(null);
  const { undo, redo, canUndo, canRedo } = useUndoRedo();

  useRegisterActions([
    { id: 'card.create', label: 'New card', run: () => setDialogState({ mode: 'create' }) },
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

  const openCreateDialog = () => setDialogState({ mode: 'create' });
  const openEditDialog = (cardId: string) => setDialogState({ mode: 'edit', cardId });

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
      </header>
      <div className="app-body">
        <ActionToolbar />
        <main className="app-main">
          {activeView === 'board' ? (
            <BoardView onCreateCard={openCreateDialog} onEditCard={openEditDialog} />
          ) : (
            <ItineraryView onCreateCard={openCreateDialog} onEditCard={openEditDialog} />
          )}
        </main>
      </div>
      {dialogState !== null && (
        <CardDialog dialogState={dialogState} onClose={() => setDialogState(null)} />
      )}
    </div>
  );
}
