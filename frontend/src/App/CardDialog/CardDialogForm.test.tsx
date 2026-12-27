import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Card } from '../../cards';
import { CardDialogForm } from './CardDialogForm';

const editCard: Card = {
  id: 'card-1',
  title: 'Museum',
  notes: 'Closed Mondays',
  dayIndex: 1,
  x: 40,
  y: 80,
  zIndex: 1,
  createdAt: 0,
  updatedAt: 0,
};

function renderDialog(
  props: {
    card?: Card;
    onSubmit?: (values: { title: string; notes: string; dayIndex: number | null }) => void;
    onDelete?: () => void;
    onClose?: () => void;
  } = {},
) {
  const onSubmit = props.onSubmit ?? vi.fn();
  const onDelete = props.onDelete ?? vi.fn();
  const onClose = props.onClose ?? vi.fn();

  render(
    <CardDialogForm card={props.card} onSubmit={onSubmit} onDelete={onDelete} onClose={onClose} />,
  );

  return { onSubmit, onDelete, onClose };
}

function getDialog() {
  const dialog = document.querySelector('dialog');
  if (!(dialog instanceof HTMLDialogElement)) {
    throw new Error('Expected a dialog element');
  }
  return dialog;
}

describe('CardDialogForm', () => {
  it('renders Create mode heading and buttons without Delete', () => {
    renderDialog();

    expect(screen.getByRole('heading', { name: 'New card' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create card' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('');
    expect(screen.getByLabelText('Notes')).toHaveValue('');
    expect(screen.getByText('Unscheduled')).toBeInTheDocument();
  });

  it('renders Edit mode heading, values, and buttons including Delete', () => {
    renderDialog({ card: editCard });

    expect(screen.getByRole('heading', { name: 'Edit card' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Museum');
    expect(screen.getByLabelText('Notes')).toHaveValue('Closed Mondays');
    expect(screen.getByText('Day 2')).toBeInTheDocument();
  });

  it('focuses the Title field when the dialog opens', () => {
    renderDialog();

    expect(screen.getByLabelText('Title')).toHaveFocus();
  });

  it('submits a trimmed title with notes and day', () => {
    const { onSubmit } = renderDialog();

    fireEvent.change(screen.getByLabelText('Title'), { target: { value: '  Senso-ji Temple  ' } });
    fireEvent.change(screen.getByLabelText('Notes'), {
      target: { value: '  Wear comfortable shoes  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Next day' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next day' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create card' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Senso-ji Temple',
      notes: '  Wear comfortable shoes  ',
      dayIndex: 1,
    });
  });

  it('disables submit while Title is empty or only whitespace', () => {
    renderDialog();

    const submit = screen.getByRole('button', { name: 'Create card' });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Title'), { target: { value: '   ' } });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Museum' } });
    expect(submit).toBeEnabled();
  });

  it('steps the day from Unscheduled through Day 1 and Day 2 and back', () => {
    renderDialog();

    expect(screen.getByText('Unscheduled')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next day' }));
    expect(screen.getByText('Day 1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next day' }));
    expect(screen.getByText('Day 2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }));
    expect(screen.getByText('Day 1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }));
    expect(screen.getByText('Unscheduled')).toBeInTheDocument();
  });

  it('disables Previous day while the day is Unscheduled', () => {
    renderDialog();

    expect(screen.getByRole('button', { name: 'Previous day' })).toBeDisabled();
  });

  it('shows Delete only in Edit mode and calls onDelete', () => {
    const { unmount } = render(
      <CardDialogForm onSubmit={vi.fn()} onDelete={vi.fn()} onClose={vi.fn()} />,
    );
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    unmount();

    const { onDelete } = renderDialog({ card: editCard });
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('dismisses on Cancel', () => {
    const { onClose } = renderDialog();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('dismisses on the close button', () => {
    const { onClose } = renderDialog();

    fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('dismisses on a backdrop click', () => {
    const { onClose } = renderDialog();

    fireEvent.click(getDialog());

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('dismisses on Escape', () => {
    const { onClose } = renderDialog();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not close when clicking inside the panel', () => {
    const { onClose } = renderDialog();

    fireEvent.click(screen.getByRole('heading', { name: 'New card' }));
    fireEvent.click(screen.getByLabelText('Title'));

    expect(onClose).not.toHaveBeenCalled();
  });
});
