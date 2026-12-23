import { useState } from 'react';
import { ActionToolbar } from './ActionToolbar';
import { useRegisterActions, useShortcutListener } from '../actions';
import { BoardView } from './BoardView';
import { CardDialog } from './CardDialog';
import { useUndoRedo } from '../cards';
import { Icon } from '../common/Icon';
import { ItineraryView } from './ItineraryView';
import styles from './App.module.css';

type DialogState = null | { mode: 'create' } | { mode: 'edit'; cardId: string };

export function App() {
  const [activeView, setActiveView] = useState<'board' | 'itinerary'>('board');
  const [dialogState, setDialogState] = useState<DialogState>(null);
  const { undo, redo, canUndo, canRedo } = useUndoRedo();

  useRegisterActions([
    {
      id: 'card.create',
      label: 'New card',
      enabled: activeView === 'board',
      run: () => setDialogState({ mode: 'create' }),
    },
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
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <span className={styles.brandBadge}>
            <Icon name="push_pin" className={styles.brandIcon} />
          </span>
          <h1 className={styles.brandName}>Wayboard</h1>
        </div>
        <nav aria-label="Workspace view" className={styles.viewSwitcher}>
          <button
            type="button"
            className={styles.viewButton}
            aria-pressed={activeView === 'board'}
            onClick={() => setActiveView('board')}
          >
            <Icon name="dashboard" className={styles.viewIcon} />
            Board
          </button>
          <button
            type="button"
            className={styles.viewButton}
            aria-pressed={activeView === 'itinerary'}
            onClick={() => setActiveView('itinerary')}
          >
            <Icon name="view_agenda" className={styles.viewIcon} />
            Itinerary
          </button>
        </nav>
        <div className={styles.headerSpacer} aria-hidden="true" />
      </header>
      <div className={styles.body}>
        <ActionToolbar />
        <main className={styles.main}>
          {activeView === 'board' ? (
            <BoardView onCreateCard={openCreateDialog} onEditCard={openEditDialog} />
          ) : (
            <ItineraryView onShowBoard={() => setActiveView('board')} onEditCard={openEditDialog} />
          )}
        </main>
      </div>
      {dialogState !== null && (
        <CardDialog dialogState={dialogState} onClose={() => setDialogState(null)} />
      )}
    </div>
  );
}
