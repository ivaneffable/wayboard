import { useEffect, useId, useRef, useState, type SubmitEvent, type SyntheticEvent } from 'react';
import { formatDayLabel, type Card } from '../../cards';
import './CardDialogForm.css';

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
      className="card-dialog"
      aria-labelledby={headingId}
      onCancel={handleCancel}
    >
      <header className="card-dialog-header">
        <h2 id={headingId}>{isEdit ? 'Edit card' : 'New card'}</h2>
        <button type="button" aria-label="Close dialog" onClick={onClose}>
          Close
        </button>
      </header>
      <form className="card-dialog-form" onSubmit={handleSubmit}>
        <div className="card-dialog-field">
          <label htmlFor={titleId}>Title</label>
          <input
            id={titleId}
            ref={titleRef}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <div className="card-dialog-field">
          <label htmlFor={notesId}>Notes</label>
          <textarea id={notesId} value={notes} onChange={(event) => setNotes(event.target.value)} />
        </div>
        <fieldset className="card-dialog-field">
          <legend id={dayId}>Day</legend>
          <div className="card-dialog-day-stepper">
            <button
              type="button"
              aria-label="Previous day"
              disabled={dayIndex === null}
              onClick={() => setDayIndex(stepDayBack(dayIndex))}
            >
              Previous
            </button>
            <output aria-live="polite" aria-labelledby={dayId}>
              {formatDayLabel(dayIndex)}
            </output>
            <button
              type="button"
              aria-label="Next day"
              onClick={() => setDayIndex(stepDayForward(dayIndex))}
            >
              Next
            </button>
          </div>
        </fieldset>
        <div className="card-dialog-footer">
          {isEdit && (
            <button type="button" onClick={onDelete}>
              Delete
            </button>
          )}
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={!canSubmit}>
            {isEdit ? 'Save' : 'Create card'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
