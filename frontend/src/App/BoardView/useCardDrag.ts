import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { Card as CardData, UpdateCardPatch } from '../../cards';

const DRAG_THRESHOLD_PX = 4;
const INTERACTIVE_SELECTOR = 'button, a, input, textarea, select';

function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null;
}

function maxZIndex(cards: readonly CardData[]): number {
  return cards.reduce((max, card) => Math.max(max, card.zIndex), 0);
}

function clampBoardCoord(value: number): number {
  return Math.max(0, value);
}

type CardDrag = {
  cardId: string;
  pointerId: number;
  element: HTMLElement;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
  dx: number;
  dy: number;
  active: boolean;
};

type UseCardDragArgs = {
  cards: readonly CardData[];
  updateCard: (id: string, patch: UpdateCardPatch) => CardData | undefined;
};

type CardDragView = {
  dragging: boolean;
  zIndex: number;
  transform: string | undefined;
  pointerHandlers: {
    onPointerDown: (event: ReactPointerEvent<HTMLLIElement>) => void;
    onPointerMove: (event: ReactPointerEvent<HTMLLIElement>) => void;
    onPointerUp: (event: ReactPointerEvent<HTMLLIElement>) => void;
    onPointerCancel: (event: ReactPointerEvent<HTMLLIElement>) => void;
  };
};

export function useCardDrag({ cards, updateCard }: UseCardDragArgs) {
  const dragRef = useRef<CardDrag | null>(null);
  const [activeDrag, setActiveDrag] = useState<{ cardId: string; dx: number; dy: number } | null>(
    null,
  );
  const [suppressTransformTransition, setSuppressTransformTransition] = useState(false);

  const clearDrag = useCallback(() => {
    const current = dragRef.current;
    dragRef.current = null;
    setActiveDrag(null);
    if (current?.active) {
      setSuppressTransformTransition(true);
    }

    if (current === null) {
      return;
    }

    if (current.element.hasPointerCapture?.(current.pointerId)) {
      current.element.releasePointerCapture(current.pointerId);
    }
  }, []);

  const cancelDrag = useCallback(() => {
    if (dragRef.current === null) {
      return;
    }
    clearDrag();
  }, [clearDrag]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape' || dragRef.current === null) {
        return;
      }
      event.preventDefault();
      cancelDrag();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [cancelDrag]);

  useLayoutEffect(() => {
    if (!suppressTransformTransition) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      setSuppressTransformTransition(false);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [suppressTransformTransition]);

  function handlePointerDown(event: ReactPointerEvent<HTMLLIElement>, card: CardData) {
    if (event.button !== 0 || isInteractiveTarget(event.target) || dragRef.current !== null) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      cardId: card.id,
      pointerId: event.pointerId,
      element: event.currentTarget,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: card.x,
      originY: card.y,
      dx: 0,
      dy: 0,
      active: false,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLLIElement>) {
    const current = dragRef.current;
    if (current === null || current.pointerId !== event.pointerId) {
      return;
    }

    const dx = event.clientX - current.startClientX;
    const dy = event.clientY - current.startClientY;
    const active = current.active || Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX;
    const next = { ...current, dx, dy, active };
    dragRef.current = next;

    if (!active) {
      return;
    }

    setActiveDrag({
      cardId: next.cardId,
      dx: clampBoardCoord(next.originX + dx) - next.originX,
      dy: clampBoardCoord(next.originY + dy) - next.originY,
    });
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLLIElement>) {
    const current = dragRef.current;
    if (current === null || current.pointerId !== event.pointerId) {
      return;
    }

    if (current.active) {
      updateCard(current.cardId, {
        x: clampBoardCoord(current.originX + current.dx),
        y: clampBoardCoord(current.originY + current.dy),
        zIndex: maxZIndex(cards) + 1,
      });
    }

    clearDrag();
  }

  function handlePointerCancel(event: ReactPointerEvent<HTMLLIElement>) {
    const current = dragRef.current;
    if (current === null || current.pointerId !== event.pointerId) {
      return;
    }
    cancelDrag();
  }

  const dragZIndex = maxZIndex(cards) + 1;

  function cardView(card: CardData): CardDragView {
    const isDragging = activeDrag?.cardId === card.id;
    const dx = isDragging ? activeDrag.dx : 0;
    const dy = isDragging ? activeDrag.dy : 0;

    return {
      dragging: isDragging,
      zIndex: isDragging ? dragZIndex : card.zIndex,
      transform: isDragging ? `translate3d(${dx}px, ${dy}px, 0)` : undefined,
      pointerHandlers: {
        onPointerDown: (event) => handlePointerDown(event, card),
        onPointerMove: handlePointerMove,
        onPointerUp: handlePointerUp,
        onPointerCancel: handlePointerCancel,
      },
    };
  }

  return {
    boardDragging: activeDrag !== null,
    freezeTransition: suppressTransformTransition,
    cardView,
  };
}
