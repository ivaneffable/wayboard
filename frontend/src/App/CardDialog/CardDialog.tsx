import { useEffect } from 'react';
import { findBoardCardPosition } from './findBoardCardPosition';
import { useCard, useCardActions, useCards } from '../../cards';
import { CardDialogForm, type CardFormValues } from './CardDialogForm';

function CreateCardDialog({ onClose }: { onClose: () => void }) {
  const cards = useCards();
  const { createCard } = useCardActions();

  function handleSubmit(values: CardFormValues) {
    createCard({ ...values, ...findBoardCardPosition(cards) });
    onClose();
  }

  return <CardDialogForm onSubmit={handleSubmit} onClose={onClose} />;
}

function EditCardDialog({ cardId, onClose }: { cardId: string; onClose: () => void }) {
  const card = useCard(cardId);
  const { updateCard, deleteCard } = useCardActions();

  useEffect(() => {
    if (card === undefined) {
      onClose();
    }
  }, [card, onClose]);

  if (card === undefined) {
    return null;
  }

  const handleSubmit = (values: CardFormValues) => {
    updateCard(card.id, values);
    onClose();
  };

  const handleDelete = () => {
    deleteCard(card.id);
    onClose();
  };

  return (
    <CardDialogForm card={card} onSubmit={handleSubmit} onDelete={handleDelete} onClose={onClose} />
  );
}

type Props = {
  dialogState: { mode: 'create' } | { mode: 'edit'; cardId: string };
  onClose: () => void;
};
export function CardDialog({ dialogState, onClose }: Props) {
  if (dialogState.mode === 'create') {
    return <CreateCardDialog onClose={onClose} />;
  }

  return <EditCardDialog cardId={dialogState.cardId} onClose={onClose} />;
}
