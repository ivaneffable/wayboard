import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Card as CardData } from '../../../cards';
import { Card } from './index';

function makeCard(overrides: Partial<CardData> & Pick<CardData, 'id' | 'title'>): CardData {
  return {
    notes: '',
    dayIndex: null,
    x: 0,
    y: 0,
    zIndex: 1,
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

function renderCard(
  props: {
    card?: CardData;
    dragging?: boolean;
    onEdit?: () => void;
    onDelete?: () => void;
  } = {},
) {
  const card = props.card ?? makeCard({ id: 'museum', title: 'Museum', dayIndex: 0 });
  const onEdit = props.onEdit ?? vi.fn();
  const onDelete = props.onDelete ?? vi.fn();
  return {
    card,
    onEdit,
    onDelete,
    ...render(<Card card={card} dragging={props.dragging} onEdit={onEdit} onDelete={onDelete} />),
  };
}

describe('Card', () => {
  it('shows the title, day label, and notes when present', () => {
    renderCard({
      card: makeCard({
        id: 'airport',
        title: 'Airport',
        notes: 'Arrive early',
        dayIndex: null,
      }),
    });

    expect(screen.getByRole('heading', { name: 'Airport' })).toBeInTheDocument();
    expect(screen.getByText('Unscheduled')).toBeInTheDocument();
    expect(screen.getByText('Arrive early')).toBeInTheDocument();
  });

  it('omits notes when they are empty', () => {
    const { container } = renderCard({
      card: makeCard({
        id: 'hotel',
        title: 'Hotel',
        notes: '',
        dayIndex: 0,
      }),
    });

    expect(screen.getByRole('heading', { name: 'Hotel' })).toBeInTheDocument();
    expect(screen.getByText('Day 1')).toBeInTheDocument();
    expect(container.querySelector('p')).toBeNull();
  });

  it('calls onEdit when Edit is activated', () => {
    const { onEdit } = renderCard({
      card: makeCard({ id: 'museum', title: 'Museum', dayIndex: 0 }),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Edit Museum' }));

    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it('calls onDelete when Delete is activated', () => {
    const { onDelete } = renderCard({
      card: makeCard({ id: 'museum', title: 'Museum', dayIndex: 0 }),
    });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Museum' }));

    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});
