import { useEffect, useId, useRef, useState, type SubmitEvent, type SyntheticEvent } from 'react';
import { formatDayLabel, type Card } from '../../cards';
import { Icon } from '../../common/Icon';
import styles from './CardDialogForm.module.css';

export type CardFormValues = { title: string; notes: string; dayIndex: number | null };

type CardDialogFormProps = {
  card?: Card;
  onSubmit: (values: CardFormValues) => void;
  onDelete?: () => void;
  onClose: () => void;
};

function stepDayBack(dayIndex: number | null): number | null {
  if (dayIndex === null || dayIndex === 0) return null;
  return dayIndex - 1;
}

function stepDayForward(dayIndex: number | null): number {
  return dayIndex === null ? 0 : dayIndex + 1;
}

export function CardDialogForm({ card, onSubmit, onDelete, onClose }: CardDialogFormProps) {
  const headingId = useId();
  const titleId = useId();
  const notesId = useId();
  const dayId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  const isEdit = card !== undefined;

  const [title, setTitle] = useState(card?.title ?? '');
  const [notes, setNotes] = useState(card?.notes ?? '');
  const [dayIndex, setDayIndex] = useState<number | null>(card?.dayIndex ?? null);

  // Keep the latest onClose so the mount-only dialog listener can call it
  // without putting onClose in that effect's deps (which would re-run showModal/close).
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;

    if (!dialog.open) {
      dialog.showModal();
    }
    titleRef.current?.focus();

    function handleDialogClick(event: globalThis.MouseEvent) {
      if (event.target === dialog) {
        onCloseRef.current();
      }
    }

    dialog.addEventListener('click', handleDialogClick);

    return () => {
      dialog.removeEventListener('click', handleDialogClick);
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  const trimmedTitle = title.trim();
  const canSubmit = trimmedTitle !== '';

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (trimmedTitle === '') return;
    onSubmit({ title: trimmedTitle, notes, dayIndex });
  }

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={headingId}
      onCancel={handleCancel}
    >
      <header className={styles.header}>
        <h2 id={headingId} className={styles.heading}>
          {isEdit ? 'Edit card' : 'New card'}
        </h2>
        <button
          type="button"
          className={styles.closeButton}
          aria-label="Close dialog"
          onClick={onClose}
        >
          <Icon name="close" className={styles.closeIcon} />
        </button>
      </header>
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor={titleId}>
            Title
          </label>
          <input
            id={titleId}
            ref={titleRef}
            className={styles.control}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor={notesId}>
            Notes
          </label>
          <textarea
            id={notesId}
            className={`${styles.control} ${styles.notes}`}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </div>
        <fieldset className={styles.field}>
          <legend id={dayId} className={styles.legend}>
            Day
          </legend>
          <div className={styles.dayStepper}>
            <button
              type="button"
              className={styles.stepButton}
              aria-label="Previous day"
              disabled={dayIndex === null}
              onClick={() => setDayIndex(stepDayBack(dayIndex))}
            >
              <Icon name="remove" className={styles.stepIcon} />
            </button>
            <output className={styles.dayValue} aria-live="polite" aria-labelledby={dayId}>
              {formatDayLabel(dayIndex)}
            </output>
            <button
              type="button"
              className={styles.stepButton}
              aria-label="Next day"
              onClick={() => setDayIndex(stepDayForward(dayIndex))}
            >
              <Icon name="add" className={styles.stepIcon} />
            </button>
          </div>
        </fieldset>
        <div className={styles.footer}>
          {isEdit && (
            <button type="button" className={styles.deleteButton} onClick={onDelete}>
              <Icon name="delete" className={styles.deleteIcon} />
              Delete
            </button>
          )}
          <div className={styles.footerActions}>
            <button type="button" className={styles.cancelButton} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={styles.submitButton} disabled={!canSubmit}>
              {isEdit ? 'Save' : 'Create card'}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
