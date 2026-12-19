import { useActions, useRunAction } from '../../actions';
import './ActionToolbar.css';

const TOOLBAR_ACTION_IDS = ['card.create', 'history.undo', 'history.redo'] as const;

export function ActionToolbar() {
  const actions = useActions();
  const runAction = useRunAction();

  return (
    <aside aria-label="Workspace actions" className="action-toolbar">
      {TOOLBAR_ACTION_IDS.map((id) => {
        const action = actions.find((entry) => entry.id === id);
        if (!action) return null;
        return (
          <button
            key={id}
            type="button"
            disabled={action.enabled === false}
            onClick={() => runAction(id)}
          >
            {action.label}
          </button>
        );
      })}
    </aside>
  );
}
