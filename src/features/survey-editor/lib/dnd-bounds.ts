import type { Modifier } from '@dnd-kit/core';

type Rect = { top: number; bottom: number; left: number; right: number; width: number; height: number };

/**
 * Keeps a dragged row inside `bounds` (both in the same coordinate space) by clamping the vertical translation.
 * When the row is taller than the bounds (a list with one entry) it stays pinned to the top edge.
 */
export const clampVerticalTransform = (
  transform: { x: number; y: number; scaleX: number; scaleY: number },
  dragging: Pick<Rect, 'top' | 'height'>,
  bounds: Pick<Rect, 'top' | 'bottom'>,
) => {
  const min = bounds.top - dragging.top;
  const max = bounds.bottom - (dragging.top + dragging.height);
  return { ...transform, y: Math.min(Math.max(transform.y, min), Math.max(min, max)) };
};

/**
 * Modifier that confines dragging to the element returned by `getBounds` (the list of real projects), so a row can
 * never be pulled into the empty space below the last project. `getScrollDelta` reports how far the scroll container
 * has moved since the drag began: the dragging rect is measured once at the start while the bounds element scrolls.
 */
export const restrictToBounds = (
  getBounds: () => HTMLElement | null,
  getScrollDelta: () => number,
): Modifier => ({ transform, draggingNodeRect }) => {
  const element = getBounds();
  if (!element || !draggingNodeRect) return transform;
  const rect = element.getBoundingClientRect();
  const scrolled = getScrollDelta();
  return clampVerticalTransform(
    transform,
    { top: draggingNodeRect.top, height: draggingNodeRect.height },
    { top: rect.top + scrolled, bottom: rect.bottom + scrolled },
  );
};
