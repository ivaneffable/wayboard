import { useActions, useRunAction } from '../../actions';
import { Icon, type IconName } from '../../common/Icon';
import styles from './ActionToolbar.module.css';

const TOOLBAR_ACTION_IDS = ['card.create', 'history.undo', 'history.redo'] as const;

const ACTION_ICONS: Record<(typeof TOOLBAR_ACTION_IDS)[number], IconName> = {
  'card.create': 'add',
  'history.undo': 'undo',
  'history.redo': 'redo',
};

export function ActionToolbar() {
  const actions = useActions();
  const runAction = useRunAction();

  return (
    <aside aria-label="Workspace actions" className={styles.dock}>
      {TOOLBAR_ACTION_IDS.map((id) => {
        const action = actions.find((entry) => entry.id === id);
        if (!action) return null;
        if (id === 'card.create' && action.enabled === false) return null;
        const isPrimary = id === 'card.create';

        return (
          <button
            key={id}
            type="button"
            className={isPrimary ? styles.primaryButton : styles.historyButton}
            disabled={action.enabled === false}
            aria-label={action.label}
            title={action.label}
            onClick={() => runAction(id)}
          >
            <Icon
              name={ACTION_ICONS[id]}
              className={isPrimary ? styles.primaryIcon : styles.historyIcon}
            />
          </button>
        );
      })}
    </aside>
  );
}
